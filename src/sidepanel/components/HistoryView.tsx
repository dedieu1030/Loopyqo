import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Segment } from "@/shared/messages";
import { formatTime } from "@/shared/messages";
import { Play, Trash2, Clock, ExternalLink } from "lucide-react";

interface HistoryViewProps {
    allSegments: Record<string, Segment[]>;
    onPlay: (segment: Segment) => void;
    onDelete: (segment: Segment) => void;
}

export function HistoryView({ allSegments, onPlay, onDelete }: HistoryViewProps) {
    const videoIds = Object.keys(allSegments);

    if (videoIds.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">No history</p>
                <p className="text-xs text-muted-foreground/70 mt-1">
                    Segments you create will appear here, organized by video.
                </p>
            </div>
        );
    }

    return (
        <ScrollArea className="h-[calc(100vh-200px)]">
            <div className="p-3 space-y-4">
                {videoIds.map((videoId) => {
                    const segs = allSegments[videoId];
                    const videoTitle = segs[0]?.videoTitle || videoId;

                    return (
                        <div key={videoId}>
                            <div className="flex items-center gap-2 mb-2">
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium truncate">{videoTitle}</p>
                                    <p className="text-[10px] text-muted-foreground/50 font-mono">{videoId}</p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 shrink-0"
                                    onClick={() =>
                                        window.open(`https://youtube.com/watch?v=${videoId}`, "_blank")
                                    }
                                >
                                    <ExternalLink className="h-3 w-3" />
                                </Button>
                            </div>

                            <div className="space-y-1.5">
                                {segs.map((seg) => (
                                    <Card
                                        key={seg.id}
                                        className="p-2.5 group hover:bg-muted/30 cursor-pointer transition-colors"
                                        onClick={() => onPlay(seg)}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-medium truncate">{seg.label}</p>
                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                    <Badge variant="secondary" className="text-[10px] px-1 py-0 font-mono">
                                                        {formatTime(seg.startTime)} → {formatTime(seg.endTime)}
                                                    </Badge>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button variant="ghost" size="icon" className="h-6 w-6">
                                                    <Play className="h-3 w-3" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 text-destructive"
                                                    onClick={(e) => { e.stopPropagation(); onDelete(seg); }}
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        </div>
                                    </Card>
                                ))}
                            </div>

                            <Separator className="mt-3" />
                        </div>
                    );
                })}
            </div>
        </ScrollArea>
    );
}
