import {
  FolderGit2,
  GitFork,
  Heart,
  LayoutGrid,
  Menu,
  Volume2,
  VolumeX,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import type { FocusEvent, KeyboardEvent, MouseEvent } from "react"

import { siteConfig } from "../config/site"
import { sounds } from "../lib/sound"

const navigationIcons = {
  "#projects": LayoutGrid,
  "#workbench": Wrench,
  "#open-bench": FolderGit2,
} satisfies Record<(typeof siteConfig.navigation)[number]["href"], LucideIcon>

export function SiteHeader() {
  const [isMobile, setIsMobile] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isSoundOn, setIsSoundOn] = useState(true)
  const wasMenuOpen = useRef(false)
  const headerRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setIsSoundOn(sounds.enabled)
    const sync = () => sounds.sync()
    document.addEventListener("visibilitychange", sync)
    return () => {
      document.removeEventListener("visibilitychange", sync)
      sounds.dispose()
    }
  }, [])

  useEffect(() => {
    if (isMobile && wasMenuOpen.current && !isMenuOpen) void sounds.play("close")
    wasMenuOpen.current = isMenuOpen
  }, [isMobile, isMenuOpen])

  useEffect(() => {
    const mobileViewport = window.matchMedia("(max-width: 760px)")

    function syncViewport() {
      setIsMobile(mobileViewport.matches)
      if (!mobileViewport.matches) {
        if (document.activeElement === menuButtonRef.current) {
          headerRef.current?.querySelector<HTMLAnchorElement>(".mini-brand")?.focus()
        }
        setIsMenuOpen(false)
      }
    }

    syncViewport()
    mobileViewport.addEventListener("change", syncViewport)
    return () => mobileViewport.removeEventListener("change", syncViewport)
  }, [])

  useEffect(() => {
    if (!isMenuOpen) {
      return
    }

    function closeOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        if (headerRef.current?.contains(document.activeElement)) {
          menuButtonRef.current?.focus({ preventScroll: true })
        }
        setIsMenuOpen(false)
      }
    }

    document.addEventListener("pointerdown", closeOnOutsidePointer)
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer)
  }, [isMenuOpen])

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && isMenuOpen) {
      event.preventDefault()
      setIsMenuOpen(false)
      menuButtonRef.current?.focus()
    }
  }

  function handleBlur(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsMenuOpen(false)
    }
  }

  function handleNavigate(event: MouseEvent<HTMLAnchorElement>) {
    if (!isMenuOpen || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }

    setIsMenuOpen(false)
    const targetId = event.currentTarget.hash.slice(1)
    const focusTarget = targetId ? document.getElementById(targetId) : menuButtonRef.current
    if (focusTarget?.hasAttribute("data-reveal")) {
      focusTarget.dataset["revealState"] = "visible"
    }
    focusTarget?.focus({ preventScroll: true })
  }

  function toggleMenu() {
    if (!isMenuOpen) void sounds.play("open")
    setIsMenuOpen((open) => !open)
  }

  const SoundIcon = isSoundOn ? Volume2 : VolumeX
  const soundToggle = (
    <button
      type="button"
      className="site-sound-toggle"
      aria-label={siteConfig.header.soundLabel}
      aria-pressed={isSoundOn}
      title={isSoundOn ? siteConfig.header.muteLabel : siteConfig.header.enableSoundLabel}
      onClick={() => setIsSoundOn(sounds.toggle())}
    >
      <SoundIcon size={19} aria-hidden="true" />
    </button>
  )

  return (
    <header
      className="site-header"
      data-reveal
      ref={headerRef}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <a
        className="mini-brand"
        href="#top"
        aria-label={siteConfig.header.homeLabel}
        onClick={handleNavigate}
      >
        <img src="/favicon.png" width="32" height="32" alt="" />
        <span>{siteConfig.header.brand}</span>
        <span>{siteConfig.header.edition}</span>
      </a>
      <div className="site-header__menu">
        {isMobile && soundToggle}
        <button
          className="site-link site-menu-toggle"
          type="button"
          ref={menuButtonRef}
          aria-expanded={isMenuOpen}
          aria-controls="site-header-links"
          onPointerDown={(event) => sounds.prime(event, isMenuOpen ? "close" : "open")}
          onClick={toggleMenu}
        >
          <span>{isMenuOpen ? siteConfig.header.closeMenuLabel : siteConfig.header.menuLabel}</span>
          <Menu className="site-menu-toggle__menu" aria-hidden="true" />
          <X className="site-menu-toggle__close" aria-hidden="true" />
        </button>
      </div>
      <div
        className="site-header__links"
        id="site-header-links"
        data-open={isMenuOpen}
        inert={isMobile && !isMenuOpen}
      >
        <div className="site-header__panel">
          <nav aria-label="Primary navigation">
            {siteConfig.navigation.map((item) => {
              const Icon = navigationIcons[item.href]
              return (
                <a className="site-link" key={item.href} href={item.href} onClick={handleNavigate}>
                  <Icon aria-hidden="true" />
                  {item.label}
                </a>
              )
            })}
          </nav>
          <div className="site-header__actions">
            {!isMobile && soundToggle}
            <a
              className="site-link site-header__external-link"
              href={siteConfig.repositoryUrl}
              rel="noreferrer"
              target="_blank"
              onClick={handleNavigate}
            >
              <GitFork aria-hidden="true" />
              <span>{siteConfig.header.sourceLabel}</span>
            </a>
            <a
              className="site-link site-header__external-link"
              href={siteConfig.header.support.href}
              rel="noreferrer"
              target="_blank"
              onClick={handleNavigate}
            >
              <Heart aria-hidden="true" />
              <span>{siteConfig.header.support.label}</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
