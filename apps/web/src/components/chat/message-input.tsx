"use client";

import { SendHorizonal } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  FormEvent,
  KeyboardEvent,
} from "react";

type Props = {
  disabled?: boolean;
  onSend: (message: string) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
};

export default function MessageInput({
  disabled = false,
  onSend,
  onTypingStart,
  onTypingStop,
}: Props) {
  const [value, setValue] = useState("");
  const typingTimeout =
    useRef<ReturnType<typeof setTimeout> | null>(
      null,
    );

  useEffect(() => {
    return () => {
      if (typingTimeout.current) {
        clearTimeout(typingTimeout.current);
      }
    };
  }, []);

  function submit(event?: FormEvent) {
    event?.preventDefault();

    const trimmed = value.trim();

    if (!trimmed || disabled) {
      return;
    }

    onSend(trimmed);
    setValue("");
    onTypingStop();
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      submit();
    }
  }

  function handleChange(nextValue: string) {
    setValue(nextValue);
    onTypingStart();

    if (typingTimeout.current) {
      clearTimeout(typingTimeout.current);
    }

    typingTimeout.current = setTimeout(
      onTypingStop,
      900,
    );
  }

  return (
    <form
      onSubmit={submit}
      className="sticky bottom-0 mt-4 rounded-[28px] border border-white/70 bg-white/85 p-3 shadow-xl shadow-violet-950/5 backdrop-blur-2xl"
    >
      <div className="flex items-end gap-3">
        <textarea
          value={value}
          disabled={disabled}
          onKeyDown={handleKeyDown}
          onChange={(event) =>
            handleChange(event.target.value)
          }
          rows={2}
          placeholder="Write a message..."
          className="max-h-32 min-h-12 flex-1 resize-none rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm leading-6 text-black outline-none transition placeholder:text-zinc-400 focus:border-violet-300 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <button
          type="submit"
          disabled={!value.trim() || disabled}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          <SendHorizonal className="h-5 w-5" />
        </button>
      </div>
    </form>
  );
}
