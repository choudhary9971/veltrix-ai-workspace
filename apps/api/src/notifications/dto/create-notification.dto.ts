import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateNotificationDto {
  @IsString()
  @MinLength(1)
  @MaxLength(140)
  title: string;

  @IsString()
  @MinLength(1)
  @MaxLength(400)
  description: string;

  @IsIn(['Task', 'Message', 'Mention', 'System'])
  type: 'Task' | 'Message' | 'Mention' | 'System';

  @IsOptional()
  @IsString()
  recipientId?: string;
}
