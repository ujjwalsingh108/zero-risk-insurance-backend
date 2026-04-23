import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './modules/auth/auth.module';
import { ClientsModule } from './modules/clients/clients.module';
import { CountryCodesModule } from './modules/country-codes/country-codes.module';
import { PrismaModule } from './modules/prisma/prisma.module';
import { PoliciesModule } from './modules/policies/policies.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    // Load .env globally across the entire app
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Database
    PrismaModule,

    // Feature modules
    AuthModule,
    ClientsModule,
    CountryCodesModule,
    PoliciesModule,
    UsersModule,
  ],
})
export class AppModule {}
