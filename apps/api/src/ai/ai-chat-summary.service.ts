import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import {
  AiAffectedEntities,
  AiAffectedMessage,
  AiAffectedUser,
  AiChatSummaryResponse,
  AiEvidence,
} from './types/ai.types';

type MessageRecord = {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  createdAt: Date;
  updatedAt: Date;
  isRead: boolean;
  sender: AiAffectedUser;
  receiver: AiAffectedUser;
};

const decisionKeywords = [
  'agreed',
  'approved',
  'confirmed',
  'decided',
  'decision',
  'final',
  'go with',
  'selected',
];

const blockerKeywords = [
  'blocked',
  'blocker',
  'cannot',
  "can't",
  'delay',
  'issue',
  'problem',
  'stuck',
  'waiting',
];

const followUpKeywords = [
  'check',
  'follow up',
  'review',
  'send update',
  'sync',
  'update',
];

const actionItemKeywords = [
  'action',
  'assign',
  'can you',
  'need to',
  'please',
  'should',
  'todo',
  'will',
];

@Injectable()
export class AiChatSummaryService {
  constructor(private readonly prisma: PrismaService) {}

  async summarizeConversation(
    currentUserId: string,
    workspaceId: string,
    otherUserId: string,
  ): Promise<AiChatSummaryResponse> {
    const conversationMembership = await this.prisma.workspaceMember.findUnique(
      {
        where: {
          workspaceId_userId: {
            workspaceId,
            userId: otherUserId,
          },
        },
        select: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    );

    if (!conversationMembership) {
      throw new NotFoundException('Conversation user not found');
    }

    const conversationWith = conversationMembership.user;

    const latestMessages = (await this.prisma.message.findMany({
      where: {
        workspaceId,
        OR: [
          {
            senderId: currentUserId,
            receiverId: otherUserId,
          },
          {
            senderId: otherUserId,
            receiverId: currentUserId,
          },
        ],
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 200,
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })) as MessageRecord[];
    const messages = latestMessages.reverse();
    const generatedAt = new Date().toISOString();
    const firstMessage = messages[0];
    const lastMessage = messages[messages.length - 1];
    const decisions = this.extractSourceBackedItems(messages, decisionKeywords);
    const blockers = this.extractSourceBackedItems(messages, blockerKeywords);
    const followUps = this.extractSourceBackedItems(messages, followUpKeywords);
    const actionItems = this.extractSourceBackedItems(
      messages,
      actionItemKeywords,
    );
    const affected: AiAffectedEntities = {
      tasks: [],
      messages: messages
        .slice(-8)
        .map((message) => this.toAffectedMessage(message)),
      users: this.uniqueUsers(
        messages.flatMap((message) => [message.sender, message.receiver]),
      ),
    };

    return {
      generatedAt,
      conversationWith,
      messageCount: messages.length,
      dateRange: {
        from: firstMessage?.createdAt.toISOString() ?? null,
        to: lastMessage?.createdAt.toISOString() ?? null,
      },
      summary: this.createSummary(
        messages,
        decisions.length,
        blockers.length,
        followUps.length,
        actionItems.length,
      ),
      decisions,
      blockers,
      followUps,
      actionItems,
      affected,
      evidence: this.createEvidence(
        messages,
        decisions,
        blockers,
        followUps,
        actionItems,
      ),
    };
  }

  private createSummary(
    messages: MessageRecord[],
    decisionCount: number,
    blockerCount: number,
    followUpCount: number,
    actionItemCount: number,
  ) {
    if (!messages.length) {
      return 'No persisted messages were found for this conversation.';
    }

    const detectedSignals =
      decisionCount + blockerCount + followUpCount + actionItemCount;

    if (!detectedSignals) {
      return `This conversation contains ${messages.length} persisted message${
        messages.length === 1 ? '' : 's'
      }, but no explicit decisions, blockers, follow-ups, or action items were detected.`;
    }

    return `Detected ${decisionCount} decision${
      decisionCount === 1 ? '' : 's'
    }, ${blockerCount} blocker${blockerCount === 1 ? '' : 's'}, ${followUpCount} follow-up${
      followUpCount === 1 ? '' : 's'
    }, and ${actionItemCount} action item${
      actionItemCount === 1 ? '' : 's'
    } from persisted conversation messages.`;
  }

  private extractSourceBackedItems(
    messages: MessageRecord[],
    keywords: string[],
  ) {
    return messages
      .filter((message) => this.containsKeyword(message.content, keywords))
      .map((message) => this.formatSourceLine(message))
      .slice(0, 5);
  }

  private containsKeyword(content: string, keywords: string[]) {
    const lowerContent = content.toLowerCase();

    return keywords.some((keyword) => lowerContent.includes(keyword));
  }

  private formatSourceLine(message: MessageRecord) {
    const senderName =
      message.sender.name?.trim() || message.sender.email || 'Someone';

    return `${senderName}: ${this.preview(message.content)}`;
  }

  private createEvidence(
    messages: MessageRecord[],
    decisions: string[],
    blockers: string[],
    followUps: string[],
    actionItems: string[],
  ): AiEvidence[] {
    const latestMessage = messages[messages.length - 1];
    const evidence: AiEvidence[] = [
      {
        label: 'Persisted messages analyzed',
        value: messages.length,
      },
      {
        label: 'Detected source-backed signals',
        value:
          decisions.length +
          blockers.length +
          followUps.length +
          actionItems.length,
      },
    ];

    if (latestMessage) {
      evidence.push({
        label: 'Latest message',
        value: this.preview(latestMessage.content),
        detail: latestMessage.createdAt.toISOString(),
      });
    }

    return evidence;
  }

  private toAffectedMessage(message: MessageRecord): AiAffectedMessage {
    return {
      id: message.id,
      preview: this.preview(message.content),
      senderId: message.senderId,
      receiverId: message.receiverId,
      createdAt: message.createdAt.toISOString(),
    };
  }

  private uniqueUsers(users: AiAffectedUser[]) {
    const seen = new Set<string>();

    return users.filter((user) => {
      if (!user.id || seen.has(user.id)) {
        return false;
      }

      seen.add(user.id);

      return true;
    });
  }

  private preview(content: string) {
    const normalized = content.replace(/\s+/g, ' ').trim();

    if (normalized.length <= 140) {
      return normalized;
    }

    return `${normalized.slice(0, 137)}...`;
  }
}
