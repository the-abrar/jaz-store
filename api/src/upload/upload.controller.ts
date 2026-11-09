import {
  Controller,
  Delete,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators';
import { User } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { UploadService } from './upload.service';
import { Express } from 'express';

@Controller('upload')
export class UploadController {
  constructor(private upload: UploadService) {}

  @Post('product')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  @UseInterceptors(FileInterceptor('file'))
  async uploadProductImage(@UploadedFile() file: Express.Multer.File, @User() user: any) {
    const result = await this.upload.uploadFile(file);
    return result;
  }

  @Delete('product/:filename')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  async deleteProductImage(@Param('filename') filename: string) {
    await this.upload.deleteFile(filename);
    return { message: 'Image deleted' };
  }
}
