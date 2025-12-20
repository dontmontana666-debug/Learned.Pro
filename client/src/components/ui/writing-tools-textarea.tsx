import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Loader2, Wand2, FileText, CheckCircle, RefreshCw, Smile, Briefcase, Minimize2, ListOrdered, Table, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";

type WritingTool = 
  | "describe"
  | "proofread"
  | "rewrite"
  | "friendly"
  | "professional"
  | "concise"
  | "summary"
  | "keypoints"
  | "list"
  | "table"
  | "compose";

interface WritingToolOption {
  id: WritingTool;
  label: string;
  icon: typeof Wand2;
  description: string;
}

const writingTools: WritingToolOption[] = [
  { id: "describe", label: "Describe", icon: FileText, description: "Describe your change" },
  { id: "proofread", label: "Proofread", icon: CheckCircle, description: "Fix grammar and spelling" },
  { id: "rewrite", label: "Rewrite", icon: RefreshCw, description: "Rewrite the text" },
  { id: "friendly", label: "Friendly", icon: Smile, description: "Make more casual and friendly" },
  { id: "professional", label: "Professional", icon: Briefcase, description: "Make more formal" },
  { id: "concise", label: "Concise", icon: Minimize2, description: "Make shorter and clearer" },
  { id: "summary", label: "Summary", icon: FileText, description: "Summarize the content" },
  { id: "keypoints", label: "Key Points", icon: ListOrdered, description: "Extract key points" },
  { id: "list", label: "List", icon: ListOrdered, description: "Convert to a list" },
  { id: "table", label: "Table", icon: Table, description: "Convert to a table" },
  { id: "compose", label: "Compose", icon: PenLine, description: "Help compose from prompt" },
];

interface WritingToolsTextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  rows?: number;
  "data-testid"?: string;
}

export function WritingToolsTextarea({
  value,
  onChange,
  placeholder,
  className,
  disabled,
  rows = 4,
  "data-testid": testId,
}: WritingToolsTextareaProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [activeTool, setActiveTool] = useState<WritingTool | null>(null);

  const applyWritingTool = async (tool: WritingTool) => {
    if (!value.trim() && tool !== "compose") {
      return;
    }

    setIsLoading(true);
    setActiveTool(tool);

    try {
      const response = await apiRequest("POST", "/api/writing-tools", {
        text: value,
        tool,
      });

      const data = await response.json();
      if (data.result) {
        onChange(data.result);
      }
    } catch (error) {
      console.error("Writing tool error:", error);
    } finally {
      setIsLoading(false);
      setActiveTool(null);
    }
  };

  return (
    <div className="relative">
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn("pr-10 custom-scrollbar", className)}
        disabled={disabled || isLoading}
        rows={rows}
        data-testid={testId}
      />
      
      <div className="absolute right-2 top-2">
        {isLoading ? (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-xs">{activeTool}</span>
          </div>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                disabled={disabled}
                data-testid="button-writing-tools"
              >
                <Wand2 className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Writing Tools
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {writingTools.map((tool) => {
                const Icon = tool.icon;
                const isDisabled = !value.trim() && tool.id !== "compose";
                return (
                  <DropdownMenuItem
                    key={tool.id}
                    onClick={() => applyWritingTool(tool.id)}
                    disabled={isDisabled}
                    className={cn(isDisabled && "opacity-50")}
                    data-testid={`writing-tool-${tool.id}`}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    <div className="flex flex-col">
                      <span>{tool.label}</span>
                    </div>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}
