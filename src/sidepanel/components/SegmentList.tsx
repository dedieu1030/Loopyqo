import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Segment } from "@/shared/messages";
import { formatTime } from "@/shared/messages";
import { Play, Square, Trash2, Pencil, Star, StarOff } from "lucide-react";

interface SegmentListProps {
    segments: Segment[];
    activeSegmentId: string | null;
    isLooping: boolean;
    onPlay: (segment: Segment) => void;
    onStop: () => void;
    onDelete: (segment: Segment) => void;
    onUpdate: (segment: Segment) => void;
}

export function SegmentList({
    segments,
    activeSegmentId,
    isLooping,
    onPlay,
    onStop,
    onDelete,
    onUpdate,
}: SegmentListProps) {
    const [editingSegment, setEditingSegment] = useState<Segment | null>(null);
    const [editLabel, setEditLabel] = useState("");
    const [editStart, setEditStart] = useState("");
    const [editEnd, setEditEnd] = useState("");
    const [editRepeats, setEditRepeats] = useState("0");
    const [editPause, setEditPause] = useState("0.5");

    const handleEdit = (seg: Segment) => {
        setEditingSegment(seg);
        setEditLabel(seg.label);
        setEditStart(formatTime(seg.startTime));
        setEditEnd(formatTime(seg.endTime));
        setEditRepeats(String(seg.repeats));
        setEditPause(String(seg.pause));
    };

    const handleSaveEdit = () => {
        if (!editingSegment) return;
        const parseT = (s: string) => {
            const parts = s.split(":");
            if (parts.length === 2) {
                const mins = parseInt(parts[0], 10);
                const secParts = parts[1].split(".");
                const secs = parseInt(secParts[0], 10);
                const ms = secParts[1] ? parseInt(secParts[1].padEnd(3, "0"), 10) : 0;
                return mins * 60 + secs + ms / 1000;
            }
            return parseFloat(s) || 0;
        };

        onUpdate({
            ...editingSegment,
            label: editLabel,
            startTime: parseT(editStart),
            endTime: parseT(editEnd),
            repeats: parseInt(editRepeats, 10) || 0,
            pause: parseFloat(editPause) || 0,
        });
        setEditingSegment(null);
    };

    const toggleFavorite = (seg: Segment) => {
        onUpdate({ ...seg, isFavorite: !seg.isFavorite });
    };

    if (segments.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
                    <Play className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">No segments yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">
                    Use the controls below the video to set A and B points, then save a segment.
                </p>
            </div>
        );
    }

    return (
        <>
            <ScrollArea className="flex-1 h-[calc(100vh-200px)]">
                <div className="p-3 space-y-2">
                    {segments.map((seg) => {
                        const isActive = seg.id === activeSegmentId && isLooping;
                        return (
                            <Card
                                key={seg.id}
                                className={`p-3 transition-all duration-200 cursor-pointer group ${isActive
                                        ? "border-green-500/50 bg-green-500/5 shadow-[0_0_12px_rgba(74,222,128,0.1)]"
                                        : "hover:border-border/80 hover:bg-muted/30"
                                    }`}
                                onClick={() => (isActive ? onStop() : onPlay(seg))}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            {isActive && (
                                                <span className="relative flex h-2 w-2 shrink-0">
                                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
                                                </span>
                                            )}
                                            <span className="text-sm font-medium truncate">{seg.label}</span>
                                            {seg.isFavorite && (
                                                <Star className="h-3 w-3 text-yellow-500 fill-yellow-500 shrink-0" />
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-mono">
                                                {formatTime(seg.startTime)}
                                            </Badge>
                                            <span className="text-muted-foreground/50">→</span>
                                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-mono">
                                                {formatTime(seg.endTime)}
                                            </Badge>
                                            <span className="text-muted-foreground/50">·</span>
                                            <span>{seg.repeats === 0 ? "∞" : `×${seg.repeats}`}</span>
                                            {seg.pause > 0 && (
                                                <>
                                                    <span className="text-muted-foreground/50">·</span>
                                                    <span>⏸ {seg.pause}s</span>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7"
                                            onClick={(e) => { e.stopPropagation(); toggleFavorite(seg); }}
                                        >
                                            {seg.isFavorite ? (
                                                <StarOff className="h-3.5 w-3.5" />
                                            ) : (
                                                <Star className="h-3.5 w-3.5" />
                                            )}
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7"
                                            onClick={(e) => { e.stopPropagation(); handleEdit(seg); }}
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-destructive hover:text-destructive"
                                            onClick={(e) => { e.stopPropagation(); onDelete(seg); }}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            </ScrollArea>

            {/* Edit Dialog */}
            <Dialog open={!!editingSegment} onOpenChange={() => setEditingSegment(null)}>
                <DialogContent className="sm:max-w-[340px]">
                    <DialogHeader>
                        <DialogTitle className="text-sm">Edit Segment</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label className="text-xs">Label</Label>
                            <Input
                                value={editLabel}
                                onChange={(e) => setEditLabel(e.target.value)}
                                className="h-8 text-sm"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Start</Label>
                                <Input
                                    value={editStart}
                                    onChange={(e) => setEditStart(e.target.value)}
                                    className="h-8 text-sm font-mono"
                                    placeholder="0:00.000"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">End</Label>
                                <Input
                                    value={editEnd}
                                    onChange={(e) => setEditEnd(e.target.value)}
                                    className="h-8 text-sm font-mono"
                                    placeholder="0:00.000"
                                />
                            </div>
                        </div>
                        <Separator />
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Repeats (0 = ∞)</Label>
                                <Input
                                    type="number"
                                    value={editRepeats}
                                    onChange={(e) => setEditRepeats(e.target.value)}
                                    className="h-8 text-sm"
                                    min={0}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Pause (s)</Label>
                                <Input
                                    type="number"
                                    value={editPause}
                                    onChange={(e) => setEditPause(e.target.value)}
                                    className="h-8 text-sm"
                                    min={0}
                                    step={0.1}
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" size="sm" onClick={() => setEditingSegment(null)}>
                            Cancel
                        </Button>
                        <Button size="sm" onClick={handleSaveEdit}>
                            Save
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
