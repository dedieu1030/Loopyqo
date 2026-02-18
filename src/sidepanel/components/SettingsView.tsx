import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Settings } from "@/shared/messages";
import { Keyboard, Settings as SettingsIcon, Repeat, Timer } from "lucide-react";

interface SettingsViewProps {
    settings: Settings;
    onUpdate: (settings: Partial<Settings>) => void;
}

export function SettingsView({ settings, onUpdate }: SettingsViewProps) {
    return (
        <ScrollArea className="h-[calc(100vh-200px)]">
            <div className="p-3 space-y-3">
                {/* Default Repeat Count */}
                <Card>
                    <CardHeader className="p-3 pb-2">
                        <div className="flex items-center gap-2">
                            <Repeat className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <CardTitle className="text-xs">Default Repeats</CardTitle>
                                <CardDescription className="text-[10px]">
                                    Applied to new segments (0 = infinite)
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-3 pt-0">
                        <div className="flex items-center gap-3">
                            <Slider
                                value={[settings.defaultRepeats]}
                                onValueChange={([v]) => onUpdate({ defaultRepeats: v })}
                                max={20}
                                min={0}
                                step={1}
                                className="flex-1"
                            />
                            <Badge variant="outline" className="text-xs font-mono min-w-[40px] justify-center">
                                {settings.defaultRepeats === 0 ? "∞" : settings.defaultRepeats}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>

                {/* Default Pause */}
                <Card>
                    <CardHeader className="p-3 pb-2">
                        <div className="flex items-center gap-2">
                            <Timer className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <CardTitle className="text-xs">Default Pause</CardTitle>
                                <CardDescription className="text-[10px]">
                                    Pause between repetitions (seconds)
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-3 pt-0">
                        <div className="flex items-center gap-3">
                            <Slider
                                value={[settings.defaultPause * 10]}
                                onValueChange={([v]) => onUpdate({ defaultPause: v / 10 })}
                                max={50}
                                min={0}
                                step={1}
                                className="flex-1"
                            />
                            <Badge variant="outline" className="text-xs font-mono min-w-[40px] justify-center">
                                {settings.defaultPause}s
                            </Badge>
                        </div>
                    </CardContent>
                </Card>

                <Separator />

                {/* Keyboard Shortcuts Reference */}
                <Card>
                    <CardHeader className="p-3 pb-2">
                        <div className="flex items-center gap-2">
                            <Keyboard className="h-4 w-4 text-muted-foreground" />
                            <CardTitle className="text-xs">Keyboard Shortcuts</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-3 pt-0 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Set Point A</span>
                            <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-muted rounded border border-border">
                                Alt + A
                            </kbd>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Set Point B</span>
                            <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-muted rounded border border-border">
                                Alt + B
                            </kbd>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Toggle Loop</span>
                            <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-muted rounded border border-border">
                                Alt + L
                            </kbd>
                        </div>
                    </CardContent>
                </Card>

                {/* About */}
                <div className="text-center py-3">
                    <p className="text-[10px] text-muted-foreground/50">Loopyqo v1.0.0</p>
                </div>
            </div>
        </ScrollArea>
    );
}
