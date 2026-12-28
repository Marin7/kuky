import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getMe } from "@/lib/auth";
import {
  getBadges,
  onBadgesInvalidate,
  type BadgeSummary,
} from "@/lib/notifications";
import { NotificationDot } from "@/components/NotificationDot";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { CourseHeaderStrip } from "@/components/courses/CourseHeaderStrip";
import { GamesHeaderLink } from "@/components/games/GamesHeaderLink";
import { gamesIcon } from "@/lib/games";
import { getCourses, isCourseAvailable, type Course } from "@/lib/courses";
import logoUrl from "@/assets/logo.png";

const EMPTY_BADGES: BadgeSummary = {
  panel: false,
  homework: false,
  quiz: false,
  learning: false,
};

export function SiteHeader() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [badges, setBadges] = useState<BadgeSummary>(EMPTY_BADGES);
  const [courses, setCourses] = useState<Course[]>([]);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    let active = true;
    const check = () =>
      getMe()
        .then((me) => {
          if (!active) return;
          setAuthed(true);
          setIsAdmin(me.role === "ADMIN");
        })
        .catch(() => {
          if (!active) return;
          setAuthed(false);
          setIsAdmin(false);
          setBadges(EMPTY_BADGES);
        });
    check();
    window.addEventListener("auth-changed", check);
    return () => {
      active = false;
      window.removeEventListener("auth-changed", check);
    };
  }, [pathname]);

  // Public course icons next to the logo; a failure must never break navigation.
  useEffect(() => {
    let active = true;
    getCourses()
      .then((c) => active && setCourses(c))
      .catch(() => active && setCourses([]));
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (!authed) {
      setBadges(EMPTY_BADGES);
      return;
    }
    let active = true;
    const load = () => {
      getBadges().then((b) => {
        if (active) setBadges(b);
      });
    };
    load();
    const unsubscribe = onBadgesInvalidate(load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authed, pathname]);

  const nav = [
    { to: "/", label: t("nav.home"), dot: false as boolean, aria: "" },
    ...(isAdmin
      ? []
      : [
          {
            to: "/sobre-mi",
            label: t("nav.about"),
            dot: false,
            aria: "",
          },
          ...(authed
            ? [
                {
                  to: "/reservas",
                  label: t("nav.schedule"),
                  dot: false,
                  aria: "",
                },
              ]
            : []),
        ]),
    ...(authed && !isAdmin
      ? [
          {
            to: "/aprendizaje",
            label: t("nav.learning"),
            dot: badges.learning,
            aria: t("notification.learning"),
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            to: "/panel",
            label: t("nav.panel"),
            dot: badges.panel,
            aria: t("notification.panel"),
          },
        ]
      : []),
    { to: "/cuenta", label: t("nav.account"), dot: false, aria: "" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-2.5">
        <Link to="/" className="flex shrink-0 items-center">
          <img
            src={logoUrl}
            alt={t("nav.brand")}
            className="h-12 w-auto max-w-[240px] object-contain sm:h-14 sm:max-w-[300px] md:h-16 md:max-w-[340px]"
          />
        </Link>

        <CourseHeaderStrip courses={courses} />
        <GamesHeaderLink />

        <nav className="hidden gap-1 text-base md:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-muted-foreground transition-colors xl:px-3 hover:bg-accent/30 hover:text-foreground"
              activeProps={{
                className:
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-foreground font-medium xl:px-3",
              }}
              activeOptions={{ exact: n.to === "/" }}
            >
              {n.label}
              {n.dot && <NotificationDot label={n.aria} />}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <LanguageSwitcher />

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                className="inline-flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-accent/30 hover:text-foreground md:hidden"
                aria-label={t("nav.openMenu")}
              >
                {open ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-64 pt-10">
              <SheetTitle className="sr-only">{t("nav.menuTitle")}</SheetTitle>
              <nav className="flex flex-col gap-1">
                {nav.map((n) => (
                  <Link
                    key={n.to}
                    to={n.to}
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-base text-muted-foreground transition-colors hover:bg-accent/30 hover:text-foreground"
                    activeProps={{
                      className:
                        "inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-base bg-accent/20 text-foreground font-medium",
                    }}
                    activeOptions={{ exact: n.to === "/" }}
                  >
                    {n.label}
                    {n.dot && <NotificationDot label={n.aria} />}
                  </Link>
                ))}
                {courses.length > 0 && (
                  <div className="mt-2 border-t border-border/40 pt-2">
                    <p className="px-3 py-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {t("courses.menuTitle")}
                    </p>
                    {courses.map((c) =>
                      isCourseAvailable(c.id) ? (
                        <Link
                          key={c.id}
                          to="/cursos/$courseId"
                          params={{ courseId: c.id }}
                          onClick={() => setOpen(false)}
                          className="block rounded-md px-3 py-2 text-base text-muted-foreground transition-colors hover:bg-accent/30 hover:text-foreground"
                        >
                          {c.name}
                        </Link>
                      ) : (
                        <span
                          key={c.id}
                          aria-disabled="true"
                          className="block cursor-not-allowed px-3 py-2 text-base text-muted-foreground/50"
                        >
                          {c.name} · {t("courses.comingSoon")}
                        </span>
                      ),
                    )}
                  </div>
                )}
                <div className="mt-2 border-t border-border/40 pt-2">
                  <Link
                    to="/juegos"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-base text-muted-foreground transition-colors hover:bg-accent/30 hover:text-foreground"
                  >
                    <img src={gamesIcon} alt="" className="h-6 w-6" />
                    {t("games.menuTitle")}
                  </Link>
                </div>
                <div className="border-t border-border/40 mt-2 pt-2">
                  <LanguageSwitcher />
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { t } = useTranslation();
  return (
    <footer className="mt-24 border-t border-border/60 bg-secondary/40">
      <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-muted-foreground">
        © {new Date().getFullYear()} {t("nav.brand")} — {t("nav.footer")}
      </div>
    </footer>
  );
}
