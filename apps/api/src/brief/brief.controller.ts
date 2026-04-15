import { Controller, Post, Body, UseInterceptors, UploadedFile, Req, ParseFilePipe, MaxFileSizeValidator, FileTypeValidator } from '@nestjs/common';
import { BriefService } from './brief.service';
import { CreateBriefDto } from './dto/create-brief.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UseGuards } from '@nestjs/common';

@Controller('briefs')
export class BriefController {
  constructor(private readonly briefService: BriefService) {}

  @UseGuards(JwtAuthGuard)
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  uploadBrief(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({ fileType: 'application/pdf|application/vnd.openxmlformats-officedocument.wordprocessingml.document|text/plain|text/markdown' }),
        ],
        fileIsRequired: false
      }),
    ) file: Express.Multer.File,
    @Body() createBriefDto: CreateBriefDto,
    @Req() req
  ) {
    return this.briefService.create(req.user.userId, createBriefDto, file);
  }

  @UseGuards(JwtAuthGuard)
  @Post('text')
  uploadTextBrief(@Body() createBriefDto: CreateBriefDto, @Req() req) {
    return this.briefService.create(req.user.userId, createBriefDto);
  }
}
