import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export type AuthenticatedRequestUser = {
  id: string;
  email?: string;
  name?: string | null;
  workspaceId: string;
};

type RequestWithUser = {
  user: AuthenticatedRequestUser;
};

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();

    return request.user;
  },
);
