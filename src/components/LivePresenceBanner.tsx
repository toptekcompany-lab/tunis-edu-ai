"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { getOrCreateDeviceId } from "@/lib/subscription";

export default function LivePresenceBanner() {
  const [onlineCount, setOnlineCount] = useState<number>(1);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const presenceKey = getOrCreateDeviceId();
    const channel = supabase.channel("online-students-presence", {
      config: {
        presence: {
          key: presenceKey,
        },
      },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        setOnlineCount(Math.max(1, count));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          try {
            await channel.track({
              online_at: new Date().toISOString(),
            });
          } catch {
            // تجاهل أخطاء التتبع الصامتة إذا كان الاتصال مؤقتاً
          }
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="w-full bg-gradient-to-l from-emerald-700 via-teal-700 to-emerald-800 px-3 py-1.5 text-center text-xs font-bold text-white shadow-xs sm:text-[13px]">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2">
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </span>
        <span>
          🟢 يوجد الآن{" "}
          <span className="mx-0.5 rounded-md bg-white/15 px-2 py-0.5 font-extrabold text-amber-200">
            {onlineCount}
          </span>{" "}
          تلميذ يراجعون دروسهم مباشرة
        </span>
      </div>
    </div>
  );
}
