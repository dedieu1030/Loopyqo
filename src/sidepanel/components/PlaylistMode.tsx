import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { Segment } from "@/shared/messages";
import { formatTime } from "@/shared/messages";
import { ListMusic, Play, GripVertical, ChevronUp, ChevronDown } from "lucide-react";

interface PlaylistModeProps {
    segments: Segment[];
    onPlayPlaylist: (segments: Segment[]) => void;
}

export function PlaylistMode({ segments, onPlayPlaylist }: PlaylistModeProps) {
    const [playlistItems, setPlaylistItems] = useState<string[]>([]);
    const [isSequential, setIsSequential] = useState(true);

    const toggleItem = (segId: string) => {
        setPlaylistItems((prev) =>
            prev.includes(segId) ? prev.filter((id) => id !== segId) : [...prev, segId]
        );
    };

    const moveUp = (index: number) => {
        if (index === 0) return;
        setPlaylistItems((prev) => {
            const next = [...prev];
            [next[index - 1], next[index]] = [next[index], next[index - 1]];
            return next;
        });
    };

    const moveDown = (index: number) => {
        if (index === playlistItems.length - 1) return;
        setPlaylistItems((prev) => {
            const next = [...prev];
            [next[index], next[index + 1]] = [next[index + 1], next[index]];
            return next;
        });
    };

    const playlistSegments = playlistItems
        .map((id) => segments.find((s) => s.id === id))
        .filter(Boolean) as Segment[];

    const handlePlay = () => {
        if (playlistSegments.length > 0) {
            onPlayPlaylist(playlistSegments);
        }
    };

    if (segments.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
                    <ListMusic className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">No segments available</p>
                <p className="text-xs text-muted-foreground/70 mt-1">
                    Create segments first, then build playlists.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full">
            {/* Playlist Controls */}
            <div className="p-3 border-b border-border space-y-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Label className="text-xs">Sequential mode</Label>
                        <Switch checked={isSequential} onCheckedChange={setIsSequential} />
                    </div>
                    <Button
                        size="sm"
                        className="h-7 text-xs gap-1"
                        disabled={playlistItems.length === 0}
                        onClick={handlePlay}
                    >
                        <Play className="h-3 w-3" />
                        Play ({playlistItems.length})
                    </Button>
                </div>
            </div>

            <ScrollArea className="flex-1">
                <div className="p-3 space-y-3">
                    {/* Selected playlist order */}
                    {playlistItems.length > 0 && (
                        <div className="space-y-1.5">
                            <p className="text-xs font-medium text-muted-foreground mb-1.5">Playlist Order</p>
                            {playlistItems.map((id, index) => {
                                const seg = segments.find((s) => s.id === id);
                                if (!seg) return null;
                                return (
                                    <Card key={`pl-${id}`} className="p-2 flex items-center gap-2 bg-primary/5">
                                        <GripVertical className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                                        <Badge
                                            variant="outline"
                                            className="text-[10px] px-1.5 py-0 shrink-0 tabular-nums"
                                        >
                                            {index + 1}
                                        </Badge>
                                        <span className="text-xs font-medium flex-1 truncate">{seg.label}</span>
                                        <span className="text-[10px] text-muted-foreground font-mono">
                                            ×{seg.repeats === 0 ? "∞" : seg.repeats}
                                        </span>
                                        <div className="flex flex-col gap-0">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-4 w-4"
                                                onClick={() => moveUp(index)}
                                                disabled={index === 0}
                                            >
                                                <ChevronUp className="h-3 w-3" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-4 w-4"
                                                onClick={() => moveDown(index)}
                                                disabled={index === playlistItems.length - 1}
                                            >
                                                <ChevronDown className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </Card>
                                );
                            })}
                        </div>
                    )}

                    {/* All segments to add */}
                    <div className="space-y-1.5">
                        <p className="text-xs font-medium text-muted-foreground mb-1.5">Available Segments</p>
                        {segments.map((seg) => {
                            const isInPlaylist = playlistItems.includes(seg.id);
                            return (
                                <Card
                                    key={seg.id}
                                    className={`p-2.5 cursor-pointer transition-all ${isInPlaylist
                                            ? "border-primary/30 bg-primary/5"
                                            : "hover:bg-muted/30"
                                        }`}
                                    onClick={() => toggleItem(seg.id)}
                                >
                                    <div className="flex items-center gap-2">
                                        <div
                                            className={`h-4 w-4 rounded border-2 flex items-center justify-center transition-colors ${isInPlaylist
                                                    ? "border-primary bg-primary"
                                                    : "border-muted-foreground/30"
                                                }`}
                                        >
                                            {isInPlaylist && (
                                                <svg
                                                    width="10"
                                                    height="10"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="3"
                                                    className="text-primary-foreground"
                                                >
                                                    <polyline points="20 6 9 17 4 12" />
                                                </svg>
                                            )}
                                        </div>
                                        <span className="text-xs font-medium flex-1 truncate">{seg.label}</span>
                                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-mono">
                                            {formatTime(seg.startTime)} → {formatTime(seg.endTime)}
                                        </Badge>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                </div>
            </ScrollArea>
        </div>
    );
}
