import { IsString, IsOptional } from 'class-validator';

export class CreateBriefDto {
  @IsString()
  @IsOptional()
  rawText?: string;
}
