import { Transform } from 'class-transformer';
import { IsEmail } from 'class-validator';

export class InviteMemberDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : '',
  )
  @IsEmail()
  email!: string;
}
