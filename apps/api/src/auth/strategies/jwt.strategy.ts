import { Injectable, UnauthorizedException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { PassportStrategy } from '@nestjs/passport';

import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';

type JwtPayload = {
  sub: string;
  email?: string;
  name?: string | null;
  workspaceId?: string;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly prisma: PrismaService,
    configService: ConfigService,
  ) {
    const jwtSecret = configService.get<string>('JWT_SECRET')?.trim();

    if (!jwtSecret) {
      throw new Error('JWT_SECRET environment variable is not set');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

      ignoreExpiration: false,

      secretOrKey: jwtSecret,
    });
  }

  async validate(payload: JwtPayload) {
    const membership = payload.workspaceId
      ? await this.prisma.workspaceMember.findUnique({
          where: {
            workspaceId_userId: {
              workspaceId: payload.workspaceId,
              userId: payload.sub,
            },
          },
          include: {
            user: true,
          },
        })
      : await this.prisma.workspaceMember.findFirst({
          where: {
            userId: payload.sub,
          },
          orderBy: {
            createdAt: 'asc',
          },
          include: {
            user: true,
          },
        });

    if (!membership) {
      throw new UnauthorizedException('Workspace access is not available');
    }

    return {
      id: payload.sub,

      email: membership.user.email,
      name: membership.user.name,
      workspaceId: membership.workspaceId,
      role: membership.role,
    };
  }
}
