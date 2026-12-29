import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { StorageModule } from './storage/storage.module';
import { IndustriasModule } from './industrias/industrias.module';
import { ChecklistModule } from './checklist/checklist.module';
import { ColgateModule } from './colgate/colgate.module';
import { CondorModule } from './condor/condor.module';
import { MarsModule } from './mars/mars.module';
import { RedbullModule } from './redbull/redbull.module';
import { MondelezModule } from './mondelez/mondelez.module';
import { ScModule } from './sc/sc.module';

@Module({
  imports: [
    // O PM2 roda o app com cwd em /dist, mas o .env fica na raiz do projeto.
    // Apontamos explicitamente para <raiz>/.env (…/dist/../.env) — vale local e produção.
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, '..', '.env'),
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      exclude: ['/api/{*splat}'],
    }),
    PrismaModule,
    StorageModule,
    IndustriasModule,
    ChecklistModule,
    ColgateModule,
    CondorModule,
    MarsModule,
    RedbullModule,
    MondelezModule,
    ScModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
