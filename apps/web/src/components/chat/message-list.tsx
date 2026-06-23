import type { ChatMessage } from "@/lib/socket";

type Props = {
  messages: ChatMessage[];
  currentUserId: string;
  typingName?: string | null;
};

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function MessageList({
  messages,
  currentUserId,
  typingName,
}: Props) {
  if (!messages.length) {
    return (
      <div className="flex min-h-[360px] items-center justify-center rounded-[28px] border border-dashed border-violet-200 bg-white/50 px-6 text-center">
        <div>
          <h3 className="text-base font-semibold">
            No messages yet
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500">
            Start the conversation with a quick
            update, question, or project note.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((message) => {
        const ownMessage =
          message.senderId === currentUserId;

        return (
          <div
            key={message.id}
            className={`flex ${
              ownMessage
                ? "justify-end"
                : "justify-start"
            }`}
          >
            <article
              className={`max-w-[82%] rounded-[24px] px-4 py-3 shadow-sm sm:max-w-[68%] ${
                ownMessage
                  ? "bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-violet-600/20"
                  : "border border-white/70 bg-white/85 text-zinc-900"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold">
                  {ownMessage
                    ? "You"
                    : (message.sender.name ??
                      message.sender.email)}
                </p>

                <time
                  className={`text-[11px] ${
                    ownMessage
                      ? "text-violet-100"
                      : "text-zinc-400"
                  }`}
                >
                  {formatTime(message.createdAt)}
                </time>
              </div>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                {message.content}
              </p>
            </article>
          </div>
        );
      })}

      {typingName && (
        <p className="rounded-full bg-white/80 px-4 py-2 text-xs font-medium text-zinc-500 shadow-sm">
          {typingName} is typing...
        </p>
      )}
    </div>
  );
}
