import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class AiAssistantQueryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(1000)
  prompt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  targetUserId?: string;
}
