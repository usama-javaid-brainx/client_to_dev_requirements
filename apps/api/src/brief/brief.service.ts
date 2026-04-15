import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBriefDto } from './dto/create-brief.dto';
import * as pdfParse from 'pdf-parse';
import * as mammoth from 'mammoth';
import * as textract from 'textract';
import { AiService } from '../ai/ai.service';

@Injectable()
export class BriefService {
  constructor(private prisma: PrismaService, private aiService: AiService) {}

  async create(userId: string, createBriefDto: CreateBriefDto, file?: Express.Multer.File) {
    let extractedText = createBriefDto.rawText;

    if (file) {
      extractedText = await this.extractTextFromFile(file);
    } else if (createBriefDto.rawText) {
      extractedText = createBriefDto.rawText;
    } else {
      throw new Error('No brief content provided.');
    }

    const brief = await this.prisma.brief.create({
      data: {
        userId,
        rawText: file ? file.buffer.toString('utf-8') : createBriefDto.rawText,
        extractedText,
        status: 'analyzing',
      },
    });

    // Trigger AI analysis in the background
    this.aiService.analyzeBrief(extractedText).then(async (analysisResult) => {
      await this.prisma.analysis.create({
        data: {
          briefId: brief.id,
          domain: analysisResult.domain || 'unknown',
          keyFeatures: analysisResult.keyFeatures || [],
          coreModules: analysisResult.coreModules || [],
          nonFunctionalRequirements: analysisResult.nonFunctionalRequirements || {},
          ambiguities: analysisResult.ambiguities || [],
          suggestedTechStack: analysisResult.suggestedTechStack || {},
          risksAndEdgeCases: analysisResult.risksAndEdgeCases || [],
          confidenceScores: analysisResult.confidence_score || {},
        },
      });
      await this.prisma.brief.update({
        where: { id: brief.id },
        data: { status: 'analyzed', domain: analysisResult.domain || 'unknown' },
      });
      // TODO: Implement WebSocket notification for analysis completion and ambiguities
    }).catch(async (error) => {
      console.error('AI analysis failed:', error);
      await this.prisma.brief.update({
        where: { id: brief.id },
        data: { status: 'failed' },
      });
    });

    return brief;
  }

  findAll() {
    return this.prisma.brief.findMany({ include: { user: true, analysis: true, clarifications: true, convertedTasks: true } });
  }

  findOne(id: string) {
    return this.prisma.brief.findUnique({ where: { id }, include: { user: true, analysis: true, clarifications: true, convertedTasks: true } });
  }

  private async extractTextFromFile(file: Express.Multer.File): Promise<string> {
    const fileBuffer = file.buffer;
    const fileExtension = file.originalname.split('.').pop().toLowerCase();

    switch (fileExtension) {
      case 'pdf':
        const pdfData = await pdfParse(fileBuffer);
        return pdfData.text;
      case 'docx':
        const docxResult = await mammoth.extractRawText({ buffer: fileBuffer });
        return docxResult.value;
      case 'txt':
      case 'md':
        return fileBuffer.toString('utf-8');
      default:
        return new Promise((resolve, reject) => {
          textract.fromBufferWithMime(file.mimetype, fileBuffer, (error, text) => {
            if (error) reject(error);
            resolve(text);
          });
        });
    }
  }
}
