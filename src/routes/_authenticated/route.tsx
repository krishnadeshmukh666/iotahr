import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { Bell, Camera, LogOut, User as UserIcon } from "lucide-react";
import { useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppSidebar } from "@/components/hr/AppSidebar";
import { Avatar, UserContext } from "@/components/hr/ui";
import { loadSessionUser, logout, useNotices } from "@/lib/store";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const user = await loadSessionUser();
    if (!user) throw redirect({ to: "/" });
    return { user };
  },
  component: Layout,
});

function Layout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const [notices] = useNotices();
  const unread = notices.filter((n) => !n.read).length;
  const qc = useQueryClient();
  const photoInput = useRef<HTMLInputElement>(null);
  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return toast.error("Use a PNG, JPG or WEBP image");
    const img = new Image();
    img.onload = async () => {
      const size = 256, c = document.createElement("canvas");
      c.width = c.height = size;
      const m = Math.min(img.width, img.height);
      c.getContext("2d")!.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
      URL.revokeObjectURL(img.src);
      const { error } = await supabase.rpc("set_my_photo", { _photo: c.toDataURL("image/jpeg", 0.85) });
      if (error) return toast.error("Could not update photo");
      toast.success("Profile photo updated");
      qc.invalidateQueries({ queryKey: ["employee-photos"] });
    };
    img.src = URL.createObjectURL(file);
  };
  return (
    <UserContext.Provider value={user}>
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <AppSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/85 px-4 backdrop-blur">
              <SidebarTrigger />
              <div className="hidden text-sm text-muted-foreground md:block">
                {user.department} · {user.location}
              </div>
              <div className="ml-auto flex items-center gap-2">
                <Link to="/notifications" className="relative rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Notifications">
                  <Bell className="h-5 w-5" />
                  {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{unread}</span>}
                </Link>
                <input ref={photoInput} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onPhoto} />
                <DropdownMenu>
                  <DropdownMenuTrigger className="flex items-center gap-2 rounded-full p-1 pr-3 transition hover:bg-muted">
                    <Avatar emp={user} size="sm" />
                    <div className="hidden text-left leading-tight sm:block">
                      <p className="text-sm font-semibold">{user.name}</p>
                      <p className="text-xs text-muted-foreground">{user.role}</p>
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      <p className="font-semibold">{user.name}</p>
                      <p className="text-xs font-normal text-muted-foreground">{user.id} · {user.designation}</p>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={(e) => { e.preventDefault(); photoInput.current?.click(); }}><Camera className="mr-2 h-4 w-4" />Change profile photo</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate({ to: "/org-tree" })}><UserIcon className="mr-2 h-4 w-4" />My place in org</DropdownMenuItem>
                    <DropdownMenuItem onClick={async () => { await logout(); toast.success("Signed out"); navigate({ to: "/", replace: true }); }}>
                      <LogOut className="mr-2 h-4 w-4" />Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </header>
            <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">
              <Outlet />
            </main>
          </div>
        </div>
      </SidebarProvider>
    </UserContext.Provider>
  );
}
