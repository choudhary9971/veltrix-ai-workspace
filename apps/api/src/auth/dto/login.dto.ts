import { Transform } from 'class-transformer';
import { IsEmail, MinLength } from 'class-validator';

export class LoginDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : '',
  )
  @IsEmail()
  email!: string;

  @MinLength(6)
  password!: string;
}
