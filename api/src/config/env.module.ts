import { Global, Module } from '@nestjs/common';
import { config } from './env';

@Global()
@Module({
  providers: [{ provide: 'CONFIG', useValue: config }],
  exports: ['CONFIG'],
})
export class ConfigModule {}
