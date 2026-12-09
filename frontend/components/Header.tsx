// frontend/components/Header.tsx
"use client";
import {
  Flex, Heading, HStack, Button, Text, Box, Avatar, IconButton, Link as ChakraLink,
} from "@chakra-ui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { FaDiscord } from "react-icons/fa";
import { LuBell, LuMenu, LuX, LuLock } from "react-icons/lu";
import Logo from "./Logo";
import { ColorModeButton } from "@/components/ui/color-mode";
import { useAuth } from "@/lib/AuthContext";
import { useNotifications } from "@/lib/NotificationContext";
import { supabase } from "@/lib/supabaseClient";
import { DISCORD_ENABLED } from "@/lib/featureFlags";
import SignInModal from "./SignInModal";

const HOVER_CLOSE_DELAY_MS = 150;
const DISCORD_INVITE_URL = "https://discord.gg/4Pa4E96j2";

const NAV_LINKS = [
  { label: "Find Jobs", href: "/#listings" },
  { label: "Post a Job", href: "/post-job" },
  { label: "Company", href: "/company" },
  { label: "Blog", href: "/blog" },
];

function formatNotificationTime(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

// Dropdown / mobile-menu link. Stays a plain <a> so routing is unchanged.
function MenuLink({
  href,
  children,
  active = false,
  py = 2,
}: {
  href: string;
  children: ReactNode;
  active?: boolean;
  py?: number;
}) {
  return (
    <Box
      asChild
      display="block"
      px={4}
      py={py}
      fontSize="sm"
      fontWeight={active ? 600 : 400}
      color={active ? "brand.fg" : "text"}
      bg={active ? "brand.subtle" : "transparent"}
      textDecoration="none"
      _hover={{ bg: "brand.subtle", color: "brand.fg" }}
      _focusVisible={{
        bg: "brand.subtle",
        outline: "2px solid",
        outlineColor: "brand.focusRing",
        outlineOffset: "-2px",
      }}
    >
      <a href={href} aria-current={active ? "page" : undefined}>{children}</a>
    </Box>
  );
}

export default function Header() {
  const { user } = useAuth();
  const { notifications, unreadCount, markAllRead } = useNotifications();
  const pathname = usePathname();
  const [modalOpen, setModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bellCloseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Tracks the last pointer type so hover only drives menus for real mice;
  // touch/keyboard use tap-to-toggle instead.
  const lastPointerType = useRef<string>("");
  const menuRef = useRef<HTMLDivElement | null>(null);
  const bellRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLDivElement | null>(null);

  // Close any open dropdown when tapping/clicking outside of it
  useEffect(() => {
    const handler = (e: PointerEvent) => {
      const target = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) setMenuOpen(false);
      if (bellRef.current && !bellRef.current.contains(target)) setBellOpen(false);
      if (navRef.current && !navRef.current.contains(target)) setNavOpen(false);
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, []);

  // Visual only: which nav link matches the current page ("/#listings" counts as home)
  const isActive = (href: string) => {
    const path = href.split("#")[0] || "/";
    return path === "/" ? pathname === "/" : pathname.startsWith(path);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const openMenu = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setBellOpen(false);
    setNavOpen(false);
    setMenuOpen(true);
  };

  const scheduleCloseMenu = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => setMenuOpen(false), HOVER_CLOSE_DELAY_MS);
  };

  const openBell = () => {
    if (bellCloseTimeoutRef.current) clearTimeout(bellCloseTimeoutRef.current);
    setMenuOpen(false);
    setNavOpen(false);
    setBellOpen(true);
    markAllRead();
  };

  const scheduleCloseBell = () => {
    if (bellCloseTimeoutRef.current) clearTimeout(bellCloseTimeoutRef.current);
    bellCloseTimeoutRef.current = setTimeout(() => setBellOpen(false), HOVER_CLOSE_DELAY_MS);
  };

  const isMouse = () => lastPointerType.current === "mouse";

  const handleBellClick = () => {
    if (isMouse()) return openBell(); // hover already handles mouse
    bellOpen ? setBellOpen(false) : openBell();
  };

  const handleAvatarClick = () => {
    if (isMouse()) return openMenu();
    menuOpen ? setMenuOpen(false) : openMenu();
  };

  const toggleNav = () => {
    setMenuOpen(false);
    setBellOpen(false);
    setNavOpen((prev) => !prev);
  };

  return (
    <>
      <Flex
        align="center"
        gap={{ base: 2, md: 6 }}
        px={{ base: 3, md: 6 }}
        py={2}
        minH="64px"
        bg="surface"
        borderBottom="1px solid"
        borderColor="line"
        position="sticky"
        top={0}
        zIndex={10}
        boxShadow="card"
        w="100%"
      >
        <Link href="/" style={{ textDecoration: "none" }}>
          <Flex align="center" gap={{ base: 2, md: 2.5 }} flexShrink={0}>
            <Logo size={32} />
            <Heading
              as="span"
              fontSize={{ base: "xl", md: "2xl" }}
              fontWeight="700"
              color={{ base: "brand.500", _dark: "brand.300" }}
              lineHeight="1"
              letterSpacing="-0.03em"
            >
              PerchRole
            </Heading>
          </Flex>
        </Link>

        {/* Desktop nav */}
        <Flex flex="1" justify="center" display={{ base: "none", md: "flex" }}>
          <HStack gap={5}>
            {NAV_LINKS.map((l) => {
              const active = isActive(l.href);
              return (
                <ChakraLink
                  asChild
                  key={l.href}
                  position="relative"
                  py={2}
                  fontSize="sm"
                  fontWeight="500"
                  color={active ? "brand.fg" : "muted"}
                  textDecoration="none"
                  _hover={{ color: "brand.fg", textDecoration: "none", _after: { transform: "scaleX(1)" } }}
                  _after={{
                    content: '""',
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: "2px",
                    height: "2px",
                    borderRadius: "full",
                    bg: { base: "brand.500", _dark: "brand.300" },
                    transform: active ? "scaleX(1)" : "scaleX(0)",
                    transformOrigin: "left",
                    transition: "transform 0.18s ease",
                  }}
                >
                  <Link href={l.href} aria-current={active ? "page" : undefined}>
                    {l.label}
                  </Link>
                </ChakraLink>
              );
            })}
          </HStack>
        </Flex>

        {/* Mobile spacer pushes actions to the right */}
        <Box flex="1" display={{ base: "block", md: "none" }} />

        <HStack gap={{ base: 1, md: 3 }} flexShrink={0}>
          {DISCORD_ENABLED ? (
            <IconButton
              asChild
              variant="ghost"
              aria-label="Join our Discord"
              size="sm"
            >
              <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer">
                <FaDiscord size={18} />
              </a>
            </IconButton>
          ) : (
            // Beta lock: no href, no handler, no invite URL in the DOM.
            // Stays focusable so keyboard and screen-reader users hear why it's unavailable.
            <IconButton
              variant="ghost"
              size="sm"
              position="relative"
              aria-disabled="true"
              aria-label="Discord community, locked while in beta"
              title="PerchRole Tech Hub is in beta. Opening soon."
              cursor="not-allowed"
              color="brand.fg"
              _hover={{ bg: "transparent" }}
              _active={{ bg: "transparent" }}
              _focusVisible={{
                outline: "2px solid",
                outlineColor: "brand.focusRing",
                outlineOffset: "2px",
              }}
              onClick={(e) => e.preventDefault()}
            >
              <Box as="span" display="inline-flex" opacity={0.5} aria-hidden="true">
                <FaDiscord size={18} />
              </Box>
              <Box
                as="span"
                position="absolute"
                right="2px"
                bottom="2px"
                display="inline-flex"
                alignItems="center"
                justifyContent="center"
                boxSize="14px"
                borderRadius="full"
                bg="brand.solid"
                color="brand.contrast"
                aria-hidden="true"
              >
                <LuLock size={9} />
              </Box>
            </IconButton>
          )}

          {user && (
            <Box
              ref={bellRef}
              position="relative"
              onPointerEnter={(e) => {
                lastPointerType.current = e.pointerType;
                if (e.pointerType === "mouse") openBell();
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") scheduleCloseBell();
              }}
            >
              <IconButton
                variant="ghost"
                aria-label="Notifications"
                size="sm"
                position="relative"
                onPointerDown={(e) => { lastPointerType.current = e.pointerType; }}
                onClick={handleBellClick}
              >
                <LuBell size={18} />
                {unreadCount > 0 && (
                  <Box
                    position="absolute"
                    top="4px"
                    right="4px"
                    bg={{ base: "brand.solid", _dark: "brand.300" }}
                    color={{ base: "brand.contrast", _dark: "brand.900" }}
                    borderRadius="full"
                    fontSize="10px"
                    fontWeight="700"
                    minW="16px"
                    h="16px"
                    px="3px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    lineHeight="1"
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Box>
                )}
              </IconButton>

              {bellOpen && (
                <Box
                  // Mobile: pin to screen edges so it can't overflow off-screen.
                  // Desktop: anchored under the bell exactly as before.
                  position={{ base: "fixed", md: "absolute" }}
                  top={{ base: "68px", md: "calc(100% + 8px)" }}
                  left={{ base: 3, md: "auto" }}
                  right={{ base: 3, md: 0 }}
                  bg="surface"
                  border="1px solid"
                  borderColor="line"
                  borderRadius="card"
                  boxShadow="raised"
                  minW={{ base: "auto", md: "300px" }}
                  maxW={{ base: "none", md: "360px" }}
                  maxH="360px"
                  overflowY="auto"
                  py={2}
                  zIndex={20}
                >
                  <Text px={4} pt={1} pb={2} fontSize="xs" fontWeight="600" color="muted">
                    Notifications
                  </Text>
                  {notifications.length === 0 ? (
                    <Text px={4} py={3} fontSize="sm" color="muted">
                      Nothing yet — activity on your jobs will show up here.
                    </Text>
                  ) : (
                    notifications.map((n) => (
                      <Box key={n.id} px={4} py={2} _hover={{ bg: "brand.subtle" }}>
                        <Text fontSize="sm" color="text">{n.message}</Text>
                        <Text fontSize="xs" color="muted" mt={0.5}>
                          {formatNotificationTime(n.createdAt)}
                        </Text>
                      </Box>
                    ))
                  )}
                </Box>
              )}
            </Box>
          )}

          <ColorModeButton />

          {user ? (
            <Box
              ref={menuRef}
              position="relative"
              onPointerEnter={(e) => {
                lastPointerType.current = e.pointerType;
                if (e.pointerType === "mouse") openMenu();
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") scheduleCloseMenu();
              }}
            >
              <Avatar.Root
                size="sm"
                cursor="pointer"
                role="button"
                aria-label="Account menu"
                _hover={{ outline: "2px solid", outlineColor: "brand.border", outlineOffset: "2px" }}
                onPointerDown={(e) => { lastPointerType.current = e.pointerType; }}
                onClick={handleAvatarClick}
              >
                <Avatar.Fallback name={user.email ?? "User"} bg="brand.muted" color="brand.fg" />
              </Avatar.Root>

              {menuOpen && (
                <Box
                  position="absolute"
                  top="calc(100% + 8px)"
                  right={0}
                  bg="surface"
                  border="1px solid"
                  borderColor="line"
                  borderRadius="card"
                  boxShadow="raised"
                  minW="200px"
                  maxH="calc(100vh - 80px)"
                  overflowY="auto"
                  py={2}
                  zIndex={20}
                >
                  <Text px={4} pt={1} pb={2} fontSize="xs" fontWeight="600" color="muted">
                    Applicant
                  </Text>
                  <MenuLink href="/#listings">Find Jobs</MenuLink>
                  <MenuLink href="/applicant/dashboard" active={pathname.startsWith("/applicant")}>
                    Dashboard
                  </MenuLink>

                  <Box borderTop="1px solid" borderColor="line" my={2} />

                  <Text px={4} pt={1} pb={2} fontSize="xs" fontWeight="600" color="muted">
                    Employer
                  </Text>
                  <MenuLink href="/post-job" active={pathname.startsWith("/post-job")}>Post a Job</MenuLink>
                  <MenuLink href="/dashboard" active={pathname === "/dashboard"}>Dashboard</MenuLink>

                  <Box borderTop="1px solid" borderColor="line" my={2} />

                  <MenuLink href="/wallet" active={pathname.startsWith("/wallet")}>Wallet</MenuLink>

                  <Box
                    as="button"
                    display="block"
                    w="full"
                    textAlign="left"
                    px={4}
                    py={2}
                    fontSize="sm"
                    color={{ base: "red.600", _dark: "red.300" }}
                    _hover={{ bg: "brand.subtle" }}
                    _focusVisible={{
                      bg: "brand.subtle",
                      outline: "2px solid",
                      outlineColor: "brand.focusRing",
                      outlineOffset: "-2px",
                    }}
                    onClick={handleSignOut}
                  >
                    Sign Out
                  </Box>
                </Box>
              )}
            </Box>
          ) : (
            <>
              <Box
                as="button"
                display={{ base: "none", md: "block" }}
                fontSize="sm"
                fontWeight="500"
                color="text"
                cursor="pointer"
                px={3}
                py={1.5}
                borderRadius="full"
                _hover={{ bg: "brand.subtle", color: "brand.fg" }}
                onClick={() => setModalOpen(true)}
              >
                Login
              </Box>
              <Button
                colorPalette="brand"
                size="sm"
                borderRadius="full"
                px={{ base: 3, md: 5 }}
                onClick={() => setModalOpen(true)}
              >
                Join Free
              </Button>
            </>
          )}

          {/* Mobile nav menu (hidden on md+) */}
          <Box ref={navRef} position="relative" display={{ base: "block", md: "none" }}>
            <IconButton
              variant="ghost"
              size="sm"
              aria-label={navOpen ? "Close menu" : "Open menu"}
              aria-expanded={navOpen}
              onClick={toggleNav}
            >
              {navOpen ? <LuX size={20} /> : <LuMenu size={20} />}
            </IconButton>

            {navOpen && (
              <Box
                position="fixed"
                top="68px"
                left={3}
                right={3}
                maxH="calc(100dvh - 80px)"
                overflowY="auto"
                bg="surface"
                border="1px solid"
                borderColor="line"
                borderRadius="card"
                boxShadow="raised"
                py={2}
                zIndex={20}
              >
                {NAV_LINKS.map((l) => (
                  <MenuLink key={l.href} href={l.href} py={3} active={isActive(l.href)}>
                    {l.label}
                  </MenuLink>
                ))}
                {!user && (
                  <>
                    <Box borderTop="1px solid" borderColor="line" my={2} />
                    <Box
                      as="button"
                      display="block"
                      w="full"
                      textAlign="left"
                      px={4}
                      py={3}
                      fontSize="sm"
                      color="text"
                      _hover={{ bg: "brand.subtle", color: "brand.fg" }}
                      _focusVisible={{
                        bg: "brand.subtle",
                        outline: "2px solid",
                        outlineColor: "brand.focusRing",
                        outlineOffset: "-2px",
                      }}
                      onClick={() => {
                        setNavOpen(false);
                        setModalOpen(true);
                      }}
                    >
                      Login
                    </Box>
                  </>
                )}
              </Box>
            )}
          </Box>
        </HStack>
      </Flex>

      <SignInModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}