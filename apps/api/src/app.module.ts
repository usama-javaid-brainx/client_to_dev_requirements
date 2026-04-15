import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { ConfigModule } from '@nestjs/config';
import { AiModule } from './ai/ai.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { BriefModule } from './brief/brief.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), 
    AiModule, 
    UserModule, 
    AuthModule,
    BriefModule
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}
