"use client";

/**
 * Chat thread, restyled for the shop (§1.2 minimal): neutral, 1px borders, rounded-lg, compact enough
 * for the 360px dock. The server owns history, so there is no reload / edit / export / copy / branch
 * picker / attachments. Tool UIs registered through the toolkit render standalone; unknown tools fall
 * back to ToolFallback. The welcome block is supplied by the caller through `components.Welcome`.
 */
import { MarkdownText } from "@/components/assistant-ui/elements/markdown-text";
import { ToolFallback } from "@/components/assistant-ui/elements/tool-fallback.aui";
import {
  ToolGroupContent,
  ToolGroupRoot,
  ToolGroupTrigger,
} from "@/components/assistant-ui/elements/tool-group.aui";
import { TooltipIconButton } from "@/components/assistant-ui/elements/tooltip-icon-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  AuiIf,
  type AssistantState,
  ComposerPrimitive,
  ErrorPrimitive,
  groupPartByType,
  MessagePrimitive,
  ThreadPrimitive,
  type ToolCallMessagePartComponent,
  useAuiState,
} from "@assistant-ui/react";
import { ArrowDownIcon, ArrowUpIcon, Loader2Icon, SquareIcon } from "lucide-react";
import {
  createContext,
  useContext,
  useState,
  type ComponentType,
  type FC,
  type PropsWithChildren,
} from "react";

export type ThreadGroupPart = MessagePrimitive.GroupedParts.GroupPart;

/**
 * Optional component overrides. `Welcome` renders while the thread is empty;
 * `ToolFallback` renders tool calls without a registered toolkit UI.
 */
export type ThreadComponents = {
  Welcome?: ComponentType | undefined;
  ToolFallback?: ToolCallMessagePartComponent | undefined;
};

export type ThreadProps = {
  components?: ThreadComponents | undefined;
  autoFocus?: boolean | undefined;
  placeholder?: string | undefined;
};

const EMPTY_COMPONENTS: ThreadComponents = {};

const ThreadComponentsContext = createContext<ThreadComponents>(EMPTY_COMPONENTS);

const messageGroupBy = groupPartByType({
  "tool-call": ["group-tool"],
  "standalone-tool-call": [],
});

const isEmptyThread = (s: AssistantState) => s.thread.messages.length === 0;

const ToolGroup: FC<PropsWithChildren<{ group: ThreadGroupPart }>> = ({ group, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <ToolGroupRoot
      variant="ghost"
      open={open || group.counts.requiresAction > 0}
      onOpenChange={setOpen}
    >
      <ToolGroupTrigger count={group.indices.length} active={group.status.type === "running"} />
      <ToolGroupContent>{children}</ToolGroupContent>
    </ToolGroupRoot>
  );
};

export const Thread: FC<ThreadProps> = ({
  components = EMPTY_COMPONENTS,
  autoFocus = false,
  placeholder = "Type a message...",
}) => {
  const { Welcome } = components;
  return (
    <ThreadComponentsContext.Provider value={components}>
      <ThreadPrimitive.Root className="aui-root aui-thread-root bg-background flex h-full min-h-0 flex-col">
        <ThreadPrimitive.Viewport
          turnAnchor="top"
          data-slot="aui_thread-viewport"
          className="relative flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pt-3">
            {Welcome && (
              <AuiIf condition={isEmptyThread}>
                <Welcome />
              </AuiIf>
            )}

            <div data-slot="aui_message-group" className="mb-4 flex flex-col gap-y-4 empty:hidden">
              <ThreadPrimitive.Messages>{() => <ThreadMessage />}</ThreadPrimitive.Messages>
            </div>

            <ThreadPrimitive.ViewportFooter className="aui-thread-viewport-footer bg-background sticky bottom-0 mt-auto flex flex-col gap-2 pb-3">
              <ThreadScrollToBottom />
              <Composer autoFocus={autoFocus} placeholder={placeholder} />
            </ThreadPrimitive.ViewportFooter>
          </div>
        </ThreadPrimitive.Viewport>
      </ThreadPrimitive.Root>
    </ThreadComponentsContext.Provider>
  );
};

const ThreadMessage: FC = () => {
  const role = useAuiState((s) => s.message.role);
  if (role === "user") return <UserMessage />;
  return <AssistantMessage />;
};

const ThreadScrollToBottom: FC = () => (
  <ThreadPrimitive.ScrollToBottom
    render={
      <TooltipIconButton
        tooltip="Scroll to bottom"
        variant="outline"
        className="aui-thread-scroll-to-bottom bg-background absolute -top-10 z-10 size-7 self-center rounded-lg disabled:invisible"
      />
    }
  >
    <ArrowDownIcon className="size-4" />
  </ThreadPrimitive.ScrollToBottom>
);

const Composer: FC<{ autoFocus: boolean; placeholder: string }> = ({ autoFocus, placeholder }) => (
  <ComposerPrimitive.Root className="aui-composer-root border-input focus-within:border-ring bg-background flex w-full items-end gap-2 rounded-lg border p-1.5">
    <ComposerPrimitive.Input
      placeholder={placeholder}
      className="aui-composer-input placeholder:text-muted-foreground max-h-32 min-h-8 flex-1 resize-none bg-transparent px-1.5 py-1 text-sm leading-6 outline-none"
      rows={1}
      autoFocus={autoFocus}
      enterKeyHint="send"
      aria-label="Message input"
    />
    <ComposerAction />
  </ComposerPrimitive.Root>
);

const ComposerAction: FC = () => (
  <>
    <AuiIf condition={(s) => !s.composer.canCancel}>
      <ComposerPrimitive.Send
        render={
          <Button
            type="button"
            size="icon-sm"
            className="aui-composer-send shrink-0 rounded-lg"
            aria-label="Send message"
          />
        }
      >
        <ArrowUpIcon className="size-4" />
      </ComposerPrimitive.Send>
    </AuiIf>
    <AuiIf condition={(s) => s.composer.canCancel}>
      <ComposerPrimitive.Cancel
        render={
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            className="aui-composer-cancel shrink-0 rounded-lg"
            aria-label="Stop"
          />
        }
      >
        <SquareIcon className="size-3.5 fill-current" />
      </ComposerPrimitive.Cancel>
    </AuiIf>
  </>
);

const MessageError: FC = () => (
  <MessagePrimitive.Error>
    <ErrorPrimitive.Root className="aui-message-error-root border-destructive/40 bg-destructive/5 text-destructive mt-2 rounded-lg border p-2 text-sm">
      <ErrorPrimitive.Message className="aui-message-error-message line-clamp-3" />
    </ErrorPrimitive.Root>
  </MessagePrimitive.Error>
);

const AssistantMessage: FC = () => {
  const { ToolFallback: ToolFallbackComponent = ToolFallback } = useContext(ThreadComponentsContext);

  return (
    <MessagePrimitive.Root data-slot="aui_assistant-message-root" data-role="assistant" className="relative">
      <div
        data-slot="aui_assistant-message-content"
        className="text-foreground flex flex-col gap-2 text-sm leading-relaxed wrap-break-word"
      >
        <MessagePrimitive.GroupedParts groupBy={messageGroupBy}>
          {({ part, children }) => {
            switch (part.type) {
              case "group-tool":
                return <ToolGroup group={part}>{children}</ToolGroup>;
              case "text":
                return <MarkdownText />;
              case "tool-call":
                return part.toolUI ?? <ToolFallbackComponent {...part} />;
              case "indicator":
                return (
                  <span
                    data-slot="aui_assistant-message-indicator"
                    role="status"
                    className="text-muted-foreground inline-flex items-center gap-1.5 text-sm"
                  >
                    <Loader2Icon className="size-4 animate-spin motion-reduce:animate-none" />
                    Thinking...
                  </span>
                );
              default:
                return null;
            }
          }}
        </MessagePrimitive.GroupedParts>
        <MessageError />
      </div>
    </MessagePrimitive.Root>
  );
};

const UserMessage: FC = () => (
  <MessagePrimitive.Root
    data-slot="aui_user-message-root"
    data-role="user"
    className="flex justify-end"
  >
    <div
      className={cn(
        "aui-user-message-content bg-muted text-foreground max-w-[85%] rounded-lg px-3 py-2 text-sm wrap-break-word whitespace-pre-wrap empty:hidden",
      )}
    >
      <MessagePrimitive.Parts />
    </div>
  </MessagePrimitive.Root>
);
