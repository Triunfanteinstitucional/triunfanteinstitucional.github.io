import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Armazenamento das fotos do checklist no GOOGLE DRIVE — SEM biblioteca externa.
 *
 * Fala direto com a API REST do Drive usando o `fetch` nativo do Node (18+).
 * Vantagem: NÃO precisa de `npm install` no servidor — basta enviar os arquivos
 * (WinSCP) e ter as credenciais no .env. Se as credenciais faltarem, o upload
 * é recusado com mensagem clara e o resto do app funciona normalmente.
 *
 * .env: GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REFRESH_TOKEN
 *       e (opcional) GOOGLE_DRIVE_FOLDER_ID.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly clientId?: string;
  private readonly clientSecret?: string;
  private readonly refreshToken?: string;
  private readonly folderConfigId?: string;
  private readonly folderName = 'Checklist Fotos';

  private accessToken: string | null = null;
  private tokenExpira = 0;
  private folderIdCache: string | null = null;

  constructor(private readonly config: ConfigService) {
    this.clientId = this.config.get<string>('GOOGLE_CLIENT_ID') || undefined;
    this.clientSecret = this.config.get<string>('GOOGLE_CLIENT_SECRET') || undefined;
    this.refreshToken = this.config.get<string>('GOOGLE_REFRESH_TOKEN') || undefined;
    this.folderConfigId = this.config.get<string>('GOOGLE_DRIVE_FOLDER_ID') || undefined;
    if (!this.isConfigured()) {
      this.logger.warn('Google Drive: credenciais ausentes no .env — upload de fotos desabilitado.');
    }
  }

  isConfigured(): boolean {
    return !!(this.clientId && this.clientSecret && this.refreshToken);
  }

  /** Access token (troca o refresh token), com cache até expirar. */
  private async getToken(): Promise<string> {
    const agora = Date.now();
    if (this.accessToken && agora < this.tokenExpira - 60_000) return this.accessToken;
    const resp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.clientId!,
        client_secret: this.clientSecret!,
        refresh_token: this.refreshToken!,
        grant_type: 'refresh_token',
      }),
    });
    if (!resp.ok) {
      throw new Error(`Falha ao autenticar no Google (${resp.status}): ${await resp.text()}`);
    }
    const j = (await resp.json()) as { access_token: string; expires_in: number };
    this.accessToken = j.access_token;
    this.tokenExpira = agora + (j.expires_in ?? 3600) * 1000;
    return this.accessToken;
  }

  private async api(token: string, url: string, init?: RequestInit): Promise<Response> {
    return fetch(url, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, ...(init?.headers ?? {}) },
    });
  }

  /** Garante a pasta de destino no Drive; retorna o folderId. */
  private async ensureFolder(token: string): Promise<string> {
    if (this.folderConfigId) return this.folderConfigId;
    if (this.folderIdCache) return this.folderIdCache;
    const q = encodeURIComponent(
      `name='${this.folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    );
    const busca = await this.api(
      token,
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&spaces=drive`,
    );
    const achado = (await busca.json()) as { files?: { id: string }[] };
    const existente = achado.files?.[0]?.id;
    if (existente) {
      this.folderIdCache = existente;
      return existente;
    }
    const criado = await this.api(token, 'https://www.googleapis.com/drive/v3/files?fields=id', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: this.folderName, mimeType: 'application/vnd.google-apps.folder' }),
    });
    const c = (await criado.json()) as { id: string };
    this.folderIdCache = c.id;
    this.logger.log(`Pasta "${this.folderName}" criada no Drive (${c.id}).`);
    return c.id;
  }

  /**
   * Sobe a imagem (já comprimida no navegador) no Drive.
   * Retorna a URL de proxy para exibir no app: `/api/fotos/<fileId>`.
   */
  async uploadImage(buffer: Buffer, nomeBase = 'foto'): Promise<string> {
    if (!this.isConfigured()) throw new Error('Google Drive não configurado no servidor.');
    const token = await this.getToken();
    const folderId = await this.ensureFolder(token);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const safe = nomeBase.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);

    const boundary = 'pexboundary' + Date.now();
    const metadata = JSON.stringify({ name: `${stamp}_${safe}.jpg`, parents: [folderId] });
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`, 'utf8'),
      Buffer.from(`--${boundary}\r\nContent-Type: image/jpeg\r\n\r\n`, 'utf8'),
      buffer,
      Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8'),
    ]);
    const resp = await this.api(
      token,
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
      {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body,
      },
    );
    if (!resp.ok) throw new Error(`Falha ao enviar ao Drive (${resp.status}): ${await resp.text()}`);
    const j = (await resp.json()) as { id: string };
    this.logger.log(`Foto salva no Drive: ${j.id} (${safe})`);
    return `/api/fotos/${j.id}`;
  }

  /** Busca a imagem do Drive (bytes) para o proxy exibir. */
  async getImageBuffer(fileId: string): Promise<Buffer> {
    if (!this.isConfigured()) throw new NotFoundException();
    try {
      const token = await this.getToken();
      const resp = await this.api(
        token,
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      );
      if (!resp.ok) throw new Error(String(resp.status));
      return Buffer.from(await resp.arrayBuffer());
    } catch {
      throw new NotFoundException('Foto não encontrada.');
    }
  }
}
