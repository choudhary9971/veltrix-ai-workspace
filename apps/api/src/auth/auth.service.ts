import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { WorkspaceRole } from '@prisma/client';

import { compare, hash } from 'bcrypt';

import { UsersService } from '../users/users.service';

import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';

type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async signup(dto: SignupDto) {
    const existingUser = await this.usersService.findByEmail(dto.email);

    if (existingUser) {
      throw new BadRequestException('User already exists');
    }

    const hashedPassword = await hash(dto.password, 10);

    const { user, workspace, membership } =
      await this.usersService.createUserWithWorkspace({
        name: dto.name,
        email: dto.email,
        password: hashedPassword,
      });

    const token = await this.createToken(user, workspace.id);

    return this.buildAuthResponse(user, token, workspace, membership.role);
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { workspace, membership } =
      await this.usersService.ensureDefaultWorkspaceForUser(user);
    const token = await this.createToken(user, workspace.id);

    return this.buildAuthResponse(user, token, workspace, membership.role);
  }

  private createToken(user: AuthUser, workspaceId: string) {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      name: user.name,
      workspaceId,
    });
  }

  private buildAuthResponse(
    user: AuthUser,
    token: string,
    workspace: {
      id: string;
      name: string;
    },
    role: WorkspaceRole,
  ) {
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      workspace: {
        id: workspace.id,
        name: workspace.name,
      },
      access_token: token,
    };
  }
}
