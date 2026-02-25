/* ============================================
   Windows 98 Desktop - JavaScript
   ============================================ */

(function () {
    'use strict';

    // ==================== STATE ====================
    let zCounter = 200;
    let activeWindowId = null;
    let dragState = null;
    let startMenuOpen = false;
    const openWindows = new Map(); // winId -> { el, minimized, taskbarBtn }

    // ==================== BOOT SEQUENCE ====================
    function runBoot() {
        const bootScreen = document.getElementById('boot-screen');
        const bar = document.getElementById('boot-bar');
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 18 + 5;
            if (progress >= 100) progress = 100;
            bar.style.width = progress + '%';
            if (progress >= 100) {
                clearInterval(interval);
                setTimeout(() => {
                    bootScreen.classList.add('fade-out');
                    setTimeout(() => {
                        bootScreen.classList.add('hidden');
                        initDesktop();
                    }, 500);
                }, 400);
            }
        }, 200);
    }

    // ==================== INIT DESKTOP ====================
    function initDesktop() {
        // Register pre-opened windows
        registerWindow('picture');
        // Contact window removed from auto-start

        // Start clock
        updateClock();
        setInterval(updateClock, 30000);
    }

    // ==================== WINDOW MANAGEMENT ====================
    function registerWindow(winId) {
        const el = document.getElementById('window-' + winId);
        if (!el || openWindows.has(winId)) return;

        el.classList.remove('hidden');
        el.style.zIndex = ++zCounter;

        // Create taskbar button
        const btn = createTaskbarButton(winId, el);
        openWindows.set(winId, { el, minimized: false, taskbarBtn: btn });
        focusWindow(winId);
    }

    function createTaskbarButton(winId, windowEl) {
        const titleText = windowEl.querySelector('.title-bar-text').textContent;
        const titleIcon = windowEl.querySelector('.title-bar-icon');

        const btn = document.createElement('div');
        btn.className = 'taskbar-program active';
        btn.dataset.winId = winId;

        if (titleIcon) {
            const iconClone = titleIcon.cloneNode(true);
            iconClone.className = 'taskbar-program-icon';
            btn.appendChild(iconClone);
        }

        const label = document.createElement('span');
        label.textContent = titleText;
        btn.appendChild(label);

        btn.addEventListener('click', () => {
            const win = openWindows.get(winId);
            if (!win) return;
            if (win.minimized) {
                win.el.classList.remove('minimized');
                win.minimized = false;
                focusWindow(winId);
            } else if (activeWindowId === winId) {
                minimizeWindow(winId);
            } else {
                focusWindow(winId);
            }
        });

        document.getElementById('taskbar-programs').appendChild(btn);
        return btn;
    }

    function focusWindow(winId) {
        const win = openWindows.get(winId);
        if (!win) return;

        // Deactivate all
        openWindows.forEach((w, id) => {
            w.el.classList.add('inactive');
            if (w.taskbarBtn) w.taskbarBtn.classList.remove('active');
        });

        // Activate this one
        win.el.classList.remove('inactive');
        win.el.style.zIndex = ++zCounter;
        if (win.taskbarBtn) win.taskbarBtn.classList.add('active');
        activeWindowId = winId;
    }

    function minimizeWindow(winId) {
        const win = openWindows.get(winId);
        if (!win) return;
        win.el.classList.add('minimized');
        win.minimized = true;
        win.el.classList.add('inactive');
        if (win.taskbarBtn) win.taskbarBtn.classList.remove('active');
        if (activeWindowId === winId) activeWindowId = null;
    }

    function maximizeWindow(winId) {
        const win = openWindows.get(winId);
        if (!win) return;
        if (win.el.classList.contains('maximized')) {
            // Restore
            win.el.classList.remove('maximized');
            if (win._restore) {
                win.el.style.top = win._restore.top;
                win.el.style.left = win._restore.left;
                win.el.style.width = win._restore.width;
                win.el.style.height = win._restore.height;
            }
        } else {
            // Save position & maximize
            win._restore = {
                top: win.el.style.top,
                left: win.el.style.left,
                width: win.el.style.width,
                height: win.el.style.height
            };
            win.el.classList.add('maximized');
        }
        focusWindow(winId);
    }

    // Made global for inline onclick handlers
    window.closeWindow = function (winId) {
        const win = openWindows.get(winId);
        if (!win) {
            // Try direct hide for non-registered windows
            const el = document.getElementById('window-' + winId);
            if (el) el.classList.add('hidden');
            return;
        }
        win.el.classList.add('hidden');
        win.el.classList.remove('maximized', 'minimized');
        if (win.taskbarBtn) win.taskbarBtn.remove();
        openWindows.delete(winId);
        if (activeWindowId === winId) activeWindowId = null;
    };

    window.openWindow = function (winId) {
        const existing = openWindows.get(winId);
        if (existing) {
            existing.el.classList.remove('minimized');
            existing.minimized = false;
            focusWindow(winId);
            return;
        }
        registerWindow(winId);
    };

    // ==================== WINDOW DRAGGING ====================
    document.addEventListener('mousedown', (e) => {
        const titleBar = e.target.closest('.title-bar');
        if (!titleBar) return;
        if (e.target.closest('.title-bar-controls')) return;

        const windowEl = titleBar.closest('.window');
        if (!windowEl) return;
        if (windowEl.classList.contains('maximized')) return;

        const winId = windowEl.dataset.winId;
        if (winId) focusWindow(winId);

        const rect = windowEl.getBoundingClientRect();
        dragState = {
            el: windowEl,
            offsetX: e.clientX - rect.left,
            offsetY: e.clientY - rect.top
        };

        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!dragState) return;
        const x = e.clientX - dragState.offsetX;
        const y = e.clientY - dragState.offsetY;
        dragState.el.style.left = x + 'px';
        dragState.el.style.top = y + 'px';
        dragState.el.style.marginLeft = '0';
    });

    document.addEventListener('mouseup', () => {
        dragState = null;
    });

    // ==================== WINDOW CONTROLS ====================
    document.addEventListener('click', (e) => {
        // Close button
        if (e.target.classList.contains('win-close')) {
            const windowEl = e.target.closest('.window');
            if (windowEl) {
                const winId = windowEl.dataset.winId;
                if (winId) window.closeWindow(winId);
            }
            return;
        }

        // Minimize button
        if (e.target.classList.contains('win-minimize')) {
            const windowEl = e.target.closest('.window');
            if (windowEl) {
                const winId = windowEl.dataset.winId;
                if (winId) minimizeWindow(winId);
            }
            return;
        }

        // Maximize button
        if (e.target.classList.contains('win-maximize')) {
            const windowEl = e.target.closest('.window');
            if (windowEl) {
                const winId = windowEl.dataset.winId;
                if (winId) maximizeWindow(winId);
            }
            return;
        }
    });

    // Focus window on click
    document.addEventListener('mousedown', (e) => {
        const windowEl = e.target.closest('.window');
        if (windowEl) {
            const winId = windowEl.dataset.winId;
            if (winId && openWindows.has(winId)) focusWindow(winId);
        }
    });

    // ==================== DESKTOP ICONS ====================
    let selectedIcon = null;
    let lastClickTime = 0;
    let lastClickIcon = null;
    let iconDragState = null;

    document.getElementById('desktop-icons').addEventListener('mousedown', (e) => {
        const icon = e.target.closest('.desktop-icon');
        if (!icon) {
            // Deselect all
            deselectAllIcons();
            return;
        }

        // Select icon
        deselectAllIcons();
        icon.classList.add('selected');
        selectedIcon = icon;

        // Double-click detection
        const now = Date.now();
        if (lastClickIcon === icon && now - lastClickTime < 400) {
            activateIcon(icon);
            lastClickTime = 0;
            lastClickIcon = null;
        } else {
            lastClickTime = now;
            lastClickIcon = icon;
        }

        // Start drag tracking
        const iconRect = icon.getBoundingClientRect();
        iconDragState = {
            el: icon,
            startX: e.clientX,
            startY: e.clientY,
            offsetX: e.clientX - iconRect.left,
            offsetY: e.clientY - iconRect.top,
            moved: false
        };

        e.stopPropagation();
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!iconDragState) return;
        // Cancel drag if no button is held (missed mouseup, e.g. tab switch)
        if (e.buttons === 0) { iconDragState = null; return; }
        const dx = e.clientX - iconDragState.startX;
        const dy = e.clientY - iconDragState.startY;
        // Only start drag after 5px movement
        if (!iconDragState.moved && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;

        if (!iconDragState.moved) {
            iconDragState.moved = true;
            const icon = iconDragState.el;
            // Only insert a placeholder if the icon is still in grid flow
            // (spit-out icons are already position:absolute, no placeholder needed)
            if (icon.style.position !== 'absolute') {
                const ph = document.createElement('div');
                ph.className = 'desktop-icon-placeholder';
                ph.style.visibility = 'hidden';
                ph.style.width = icon.offsetWidth + 'px';
                ph.style.height = icon.offsetHeight + 'px';
                icon.parentNode.insertBefore(ph, icon);
                iconDragState.placeholder = ph;
            }
        }

        const icon = iconDragState.el;
        if (icon.style.position !== 'absolute') {
            icon.style.position = 'absolute';
        }
        const desktop = document.getElementById('desktop');
        const dRect = desktop.getBoundingClientRect();
        icon.style.left = (e.clientX - dRect.left - iconDragState.offsetX) + 'px';
        icon.style.top = (e.clientY - dRect.top - iconDragState.offsetY) + 'px';
    });

    document.addEventListener('mouseup', (e) => {
        if (iconDragState) {
            // Check for Recycle Bin shenanigans
            if (iconDragState.moved) {
                const trashIcon = document.querySelector('.desktop-icon[data-action="open-recyclebin"]');
                const draggedIcon = iconDragState.el;
                const action = draggedIcon.dataset.action;
                const mouseX = e.clientX;
                const mouseY = e.clientY;

                if (trashIcon && (action === 'open-mycomputer' || action === 'open-mydocuments')) {
                    const trashRect = trashIcon.getBoundingClientRect();
                    
                    // Collision check — is mouse inside the recycle bin icon?
                    if (mouseX >= trashRect.left && mouseX <= trashRect.right &&
                        mouseY >= trashRect.top && mouseY <= trashRect.bottom) {
                        
                        // Prevent normal drop cleanup
                        const placeholder = iconDragState.placeholder;
                        
                        // 1. Hide the icon (it "went into" the bin)
                        draggedIcon.style.visibility = 'hidden';
                        
                        // 2. Shake the bin (rejection!)
                        trashIcon.style.animation = 'none';
                        // Force reflow to restart animation
                        void trashIcon.offsetWidth;
                        trashIcon.style.animation = 'shake-bin 0.8s ease-in-out';
                        trashIcon.addEventListener('animationend', () => {
                            trashIcon.style.animation = '';
                        }, { once: true });

                        // 3. After shake, spit icon back out
                        setTimeout(() => {
                            // Make icon visible again
                            draggedIcon.style.visibility = '';
                            
                            // Ensure it stays absolutely positioned (no grid reflow)
                            draggedIcon.style.position = 'absolute';
                            
                            // Keep the placeholder so grid doesn't reflow
                            // (placeholder stays to hold the original grid slot)
                            
                            // Get the bin's position to spit FROM there
                            const binRect = trashIcon.getBoundingClientRect();
                            const desktopRect = document.getElementById('desktop').getBoundingClientRect();
                            const binCenterX = binRect.left - desktopRect.left + binRect.width / 2;
                            const binCenterY = binRect.top - desktopRect.top + binRect.height / 2;
                            
                            // Place icon at bin center first
                            draggedIcon.style.left = (binCenterX - 30) + 'px';
                            draggedIcon.style.top = (binCenterY - 30) + 'px';
                            
                            // Force layout before adding transition
                            void draggedIcon.offsetWidth;
                            
                            // Add spit transition
                            draggedIcon.classList.add('spit-out-transition');
                            
                            // Spit to the right side of the screen
                            const rightZone = desktopRect.width * 0.65;
                            let newLeft = rightZone + Math.random() * (desktopRect.width * 0.25);
                            let newTop = 40 + Math.random() * (desktopRect.height - 120);
                            
                            // Keep on screen
                            newLeft = Math.max(20, Math.min(newLeft, desktopRect.width - 90));
                            newTop = Math.max(20, Math.min(newTop, desktopRect.height - 90));

                            draggedIcon.style.left = newLeft + 'px';
                            draggedIcon.style.top = newTop + 'px';

                            // Cleanup transition class
                            setTimeout(() => {
                                draggedIcon.classList.remove('spit-out-transition');
                            }, 500);
                        }, 900); // Wait for shake to finish
                        
                        iconDragState = null;
                        return; // Skip normal mouseup cleanup
                    }
                }
            }
            iconDragState = null;
        }
    });

    // Cancel drag if window loses focus (e.g. link opened in new tab)
    window.addEventListener('blur', () => { iconDragState = null; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) iconDragState = null; });

    // Also handle touch for mobile
    document.getElementById('desktop-icons').addEventListener('touchstart', (e) => {
        const icon = e.target.closest('.desktop-icon');
        if (icon) {
            deselectAllIcons();
            icon.classList.add('selected');
            const now = Date.now();
            if (lastClickIcon === icon && now - lastClickTime < 400) {
                activateIcon(icon);
                lastClickTime = 0;
            } else {
                lastClickTime = now;
                lastClickIcon = icon;
            }
        }
    });

    function deselectAllIcons() {
        document.querySelectorAll('.desktop-icon.selected').forEach(i => i.classList.remove('selected'));
        selectedIcon = null;
    }

    function activateIcon(icon) {
        const action = icon.dataset.action;
        if (action === 'open-link') {
            const url = icon.dataset.url;
            if (url) window.open(url, '_blank');
            // Deselect icon so it doesn't stay selected/draggable when user returns
            deselectAllIcons();
            iconDragState = null;
        } else if (action === 'open-mycomputer') {
            window.openWindow('mycomputer');
        } else if (action === 'open-recyclebin') {
            window.openWindow('recyclebin');
        } else if (action === 'open-ie') {
            window.openWindow('ie');
        } else if (action === 'open-notepad') {
            window.openWindow('notepad');
        } else if (action === 'open-mydocuments') {
            window.openWindow('mydocuments');
        } else if (action === 'open-file') {
            const file = icon.dataset.file;
            if (file) window.openFile(file);
        } else if (action === 'open-minesweeper') {
            window.openWindow('minesweeper');
            if (!window._mineInitialized) mineNewGame();
        } else if (action === 'open-camera') {
            window.openWindow('camera');
        }
    }

    // Click on desktop to deselect
    document.getElementById('desktop').addEventListener('mousedown', (e) => {
        if (e.target === document.getElementById('desktop') ||
            e.target === document.getElementById('desktop-icons')) {
            deselectAllIcons();
        }
    });

    // ==================== START MENU ====================
    const startBtn = document.getElementById('start-btn');
    const startMenu = document.getElementById('start-menu');

    startBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleStartMenu();
    });

    function toggleStartMenu() {
        startMenuOpen = !startMenuOpen;
        if (startMenuOpen) {
            startMenu.classList.add('open');
            startBtn.classList.add('active');
        } else {
            closeStartMenu();
        }
    }

    window.closeStartMenu = function () {
        startMenuOpen = false;
        startMenu.classList.remove('open');
        startBtn.classList.remove('active');
    };

    // Close start menu on outside click
    document.addEventListener('mousedown', (e) => {
        if (startMenuOpen &&
            !startMenu.contains(e.target) &&
            !startBtn.contains(e.target)) {
            window.closeStartMenu();
        }
    });

    // ==================== CONTEXT MENU ====================
    const ctxMenu = document.getElementById('context-menu');

    document.getElementById('desktop').addEventListener('contextmenu', (e) => {
        // Only show on desktop background, not on windows or icons
        if (e.target.closest('.window') || e.target.closest('.desktop-icon')) return;
        e.preventDefault();
        ctxMenu.style.left = Math.min(e.clientX, window.innerWidth - 170) + 'px';
        ctxMenu.style.top = Math.min(e.clientY, window.innerHeight - 150) + 'px';
        ctxMenu.classList.add('open');
    });

    document.addEventListener('mousedown', (e) => {
        if (!ctxMenu.contains(e.target)) {
            ctxMenu.classList.remove('open');
        }
    });

    document.addEventListener('click', (e) => {
        if (ctxMenu.contains(e.target) && e.target.classList.contains('ctx-item')) {
            ctxMenu.classList.remove('open');
        }
    });

    window.arrangeIcons = function () {
        // Remove all placeholders
        document.querySelectorAll('.desktop-icon-placeholder').forEach(ph => ph.remove());
        // Reset all icons to grid flow (remove absolute positioning)
        document.querySelectorAll('.desktop-icon').forEach(icon => {
            icon.style.position = '';
            icon.style.left = '';
            icon.style.top = '';
        });
        ctxMenu.classList.remove('open');
    };

    // ==================== RUN ERROR ====================
    window.showRunError = function () {
        const errorTitle = document.getElementById('error-title');
        const errorMsg = document.getElementById('error-message');
        if (errorTitle) errorTitle.textContent = 'Run';
        if (errorMsg) errorMsg.textContent = "Nah, can't do that. This isn't a real computer.";
        window.openWindow('error');
    };

    // ==================== CLOCK ====================
    function updateClock() {
        const now = new Date();
        let h = now.getHours();
        const m = String(now.getMinutes()).padStart(2, '0');
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        document.getElementById('clock').textContent = h + ':' + m + ' ' + ampm;
    }

    // ==================== FILE CONTENTS ====================
    const fileContents = {
        todo: {
            name: 'todo.txt',
            content: `TODO List - RaymonDev
=====================
Last updated: 11/14/1998

[x] Finish old portfolio website
[x] Upload new photos to GeoCities
[ ] Learn Java servlets
[ ] Fix that CSS bug on the contact page
[ ] Reply to Miguel's email about the project
[ ] Buy more RAM (64MB should be enough??)
[ ] Back up C: drive to ZIP disks
[ ] Update Netscape bookmarks
[x] Install Visual Basic 6.0
[ ] Read "Design Patterns" book (chapter 4)
[ ] Call ISP about connection dropping
[ ] Try that new search engine "Google"

NOTES:
- The FTP server keeps timing out after 10min
- Need to defrag the hard drive this weekend
- Mom's birthday is next Tuesday!!!`
        },
        readme: {
            name: 'readme.txt',
            content: `README.TXT
==========

Welcome to my computer!

My name is RaymonDev.
This is my personal Windows 98 workstation.

If you're reading this, you've somehow found
your way into my desktop. Feel free to look
around, but please don't delete anything :)

System Specifications:
  CPU: AMD K6-2 350MHz
  RAM: 128MB SDRAM
  HDD: 6.4GB Western Digital
  GPU: ATI Rage Pro 8MB
  Monitor: 17" Sony Trinitron
  OS: Windows 98 Second Edition

Contact: RaymonDev
  Web: distortedsignal.com
  GitHub: github.com/RaymonDev

Last updated: 12/02/1998`
        },
        diary: {
            name: 'diary.txt',
            content: `Personal Log - DO NOT READ
==========================

September 3, 1998
Stayed up until 4am trying to fix a JavaScript
bug. Turns out I forgot a semicolon. 4 hours.
One semicolon. I need to rethink my life.

October 17, 1998
Downloaded this new browser called "Mozilla."
It's actually pretty fast. Still using IE at
work though because the boss says so.

November 2, 1998
Had the craziest idea for a project - what if
you could make a whole operating system inside
a web browser? Like a desktop with windows and
everything? People would think I'm crazy.
...I'm going to do it anyway.

November 28, 1998
The web desktop is coming along. Got draggable
windows working! The taskbar looks almost real.
Nobody believes this will be useful but I think
someday everything will run in the browser.

December 1, 1998
It's 3am. I just added a start menu. I can't
stop smiling. This is the coolest thing I've
ever built. Future me, if you're reading this:
I hope you kept coding.`
        },
        passwords: {
            name: 'passwords.txt',
            content: `MY PASSWORDS - KEEP SECRET!!!
=============================

Email: raymon98@hotmail.com
  Password: ********

GeoCities:
  Username: raymondev
  Password: ********

ICQ: 29471038
  Password: ********

FTP Server:
  Host: ftp.distortedsignal.com
  User: raymon
  Password: ********

School network:
  Password: ********

NOTE: I should probably stop keeping
passwords in a text file on my desktop...
but what's the worst that could happen? :)

Actually, maybe I'll encrypt this later.
Is PGP still free?`
        },
        ideas: {
            name: 'project_ideas.txt',
            content: `PROJECT IDEAS - RaymonDev
=========================

1. Web-based operating system
   - Desktop with draggable windows
   - Start menu, taskbar, the works
   - Would be INSANE if it actually worked
   Status: IN PROGRESS!! :D

2. Network route visualizer
   - Show traceroute paths on a map
   - Could use those Java applets maybe?
   Status: Planning

3. Chess AI in Python
   - Minimax algorithm with alpha-beta pruning
   - Maybe a neural network later? (ambitious)
   Status: Started

4. Snippet manager
   - Store code snippets by language
   - Quick search and copy
   Status: Idea phase

5. WiFi signal mapper
   - Walk around with laptop
   - Map signal strength
   - Need to learn about 802.11b first
   Status: Research

6. Some kind of guessing game?
   - 20 questions but for the internet
   - AI that learns from answers
   - Could be fun as a web app
   Status: Brainstorming

CRAZY IDEAS (probably impossible):
- A phone that runs a full web browser
- Video calls over the internet (LOL)
- Storing all your files "in the cloud"
  (what does that even mean?)
- A search engine that actually works well`
        },
        links: {
            name: 'cool_links.txt',
            content: `COOL WEBSITES I FOUND
=====================
Last updated: 11/30/1998

SEARCH ENGINES:
  http://www.altavista.com
  http://www.yahoo.com
  http://www.google.com  <- NEW! Try this one!
  http://www.lycos.com
  http://www.webcrawler.com

PROGRAMMING:
  http://www.w3.org
  http://developer.netscape.com/docs/manuals/js
  http://www.cgi-resources.com
  http://www.perl.com
  http://java.sun.com

FUN STUFF:
  http://www.hamsterdance.com
  http://www.spacejam.com
  http://www.zombo.com  <- You can do anything!
  http://www.angelfire.com/games/
  http://www.newgrounds.com

MY FRIENDS' SITES:
  http://www.geocities.com/SiliconValley/Port/1234
  http://members.tripod.com/~darkcodez
  http://www.angelfire.com/wa/hackerz98/

DOWNLOAD:
  http://www.download.com
  http://www.tucows.com (5 cows rating!)
  http://www.winamp.com (it really whips
    the llamas ass)

WEBMASTER TOOLS:
  http://www.htmlgoodies.com
  http://www.cooltext.com (free banners!)
  http://counter.digits.com (hit counter)`
        },
        syslog: {
            name: 'system.log',
            content: `[12/02/1998 08:14:22] Windows 98 SE starting...
[12/02/1998 08:14:23] Loading HIMEM.SYS
[12/02/1998 08:14:23] Loading EMM386.EXE
[12/02/1998 08:14:24] MSCDEX loaded, drive D:
[12/02/1998 08:14:25] Loading network drivers...
[12/02/1998 08:14:26] TCP/IP initialized
[12/02/1998 08:14:26] DHCP: 192.168.1.107
[12/02/1998 08:14:27] Desktop loaded successfully
[12/02/1998 08:15:01] Explorer.exe started
[12/02/1998 08:15:03] Systray: Volume control loaded
[12/02/1998 08:15:03] Systray: Clock active
[12/02/1998 08:22:17] Application started: NOTEPAD.EXE
[12/02/1998 08:23:44] Application closed: NOTEPAD.EXE
[12/02/1998 08:30:12] Application started: IEXPLORE.EXE
[12/02/1998 08:30:15] Connecting to www.google.com...
[12/02/1998 08:30:18] Connection established (28.8kbps)
[12/02/1998 08:45:33] WARNING: Low disk space on C:
[12/02/1998 08:45:33] Available: 847MB of 6.4GB
[12/02/1998 09:01:17] Dial-Up Networking: Disconnected
[12/02/1998 09:01:18] Dial-Up Networking: Reconnecting...
[12/02/1998 09:01:45] Dial-Up Networking: Connected
[12/02/1998 09:12:08] Application started: WINMINE.EXE
[12/02/1998 09:12:09] WINMINE.EXE loaded successfully
[12/02/1998 09:12:09] User is having a great time
[12/02/1998 09:30:00] Scheduled: ScanDisk C:
[12/02/1998 09:30:01] ScanDisk: No errors found
[12/02/1998 10:14:55] Application started: MSPAINT.EXE
[12/02/1998 10:32:11] File saved: C:\\My Documents\\vacation.bmp
[12/02/1998 10:45:00] System idle
[12/02/1998 11:00:00] Screen saver activated: Maze
[12/02/1998 11:23:17] User activity detected
[12/02/1998 11:23:18] Screen saver deactivated`
        }
    };

    // Image data - using placeholder services for retro-feeling images
    const imageFiles = {
        vacation: {
            name: 'vacation.bmp',
            url: 'https://picsum.photos/seed/vacation98/400/300',
            caption: 'Summer vacation - Malaga, 1998'
        },
        cat: {
            name: 'my_cat.bmp',
            url: 'https://cataas.com/cat?width=400&height=300',
            caption: 'My cat Pixel <3'
        },
        setup: {
            name: 'desk_setup.bmp',
            url: 'https://picsum.photos/id/180/400/300',
            caption: 'My battlestation - Dec 1998'
        }
    };

    window.openFile = function (fileId) {
        const file = fileContents[fileId];
        if (!file) return;
        // Close existing fileview if open, then reopen with new content
        window.closeWindow('fileview');
        setTimeout(() => {
            document.getElementById('fileview-title').textContent = file.name + ' - Notepad';
            document.getElementById('fileview-content').value = file.content;
            window.openWindow('fileview');
        }, 50);
    };

    window.openImageViewer = function (imageId) {
        const img = imageFiles[imageId];
        if (!img) return;
        window.closeWindow('imgview');
        setTimeout(() => {
            document.getElementById('imgview-title').textContent = img.name + ' - Image Preview';
            document.getElementById('imgview-img').src = img.url;
            document.getElementById('imgview-img').alt = img.caption;
            document.getElementById('imgview-status').textContent = img.caption;
            window.openWindow('imgview');
        }, 50);
    };

    // ==================== MINESWEEPER ====================
    const MINE_ROWS = 9, MINE_COLS = 9, MINE_COUNT = 10;
    let mineBoard = [], mineRevealed = [], mineFlagged = [], mineGameOver = false, mineWon = false;
    let mineTimerInterval = null, mineTime = 0, mineFirstClick = true;
    window._mineInitialized = false;

    window.mineNewGame = function () {
        mineGameOver = false;
        mineWon = false;
        mineFirstClick = true;
        mineTime = 0;
        if (mineTimerInterval) clearInterval(mineTimerInterval);
        mineTimerInterval = null;
        document.getElementById('mine-timer').textContent = '000';
        document.getElementById('mine-count').textContent = String(MINE_COUNT).padStart(3, '0');
        document.getElementById('mine-face').textContent = '\u{1F642}';
        mineBoard = [];
        mineRevealed = [];
        mineFlagged = [];
        for (let r = 0; r < MINE_ROWS; r++) {
            mineBoard[r] = new Array(MINE_COLS).fill(0);
            mineRevealed[r] = new Array(MINE_COLS).fill(false);
            mineFlagged[r] = new Array(MINE_COLS).fill(false);
        }
        window._mineInitialized = true;
        mineRender();
    };

    function minePlaceMines(excludeR, excludeC) {
        let placed = 0;
        while (placed < MINE_COUNT) {
            const r = Math.floor(Math.random() * MINE_ROWS);
            const c = Math.floor(Math.random() * MINE_COLS);
            if (mineBoard[r][c] === -1) continue;
            if (Math.abs(r - excludeR) <= 1 && Math.abs(c - excludeC) <= 1) continue;
            mineBoard[r][c] = -1;
            placed++;
        }
        // Calculate numbers
        for (let r = 0; r < MINE_ROWS; r++) {
            for (let c = 0; c < MINE_COLS; c++) {
                if (mineBoard[r][c] === -1) continue;
                let count = 0;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        const nr = r + dr, nc = c + dc;
                        if (nr >= 0 && nr < MINE_ROWS && nc >= 0 && nc < MINE_COLS && mineBoard[nr][nc] === -1) count++;
                    }
                }
                mineBoard[r][c] = count;
            }
        }
    }

    function mineRevealCell(r, c) {
        if (r < 0 || r >= MINE_ROWS || c < 0 || c >= MINE_COLS) return;
        if (mineRevealed[r][c] || mineFlagged[r][c]) return;
        mineRevealed[r][c] = true;
        if (mineBoard[r][c] === 0) {
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    mineRevealCell(r + dr, c + dc);
                }
            }
        }
    }

    function mineCheckWin() {
        for (let r = 0; r < MINE_ROWS; r++) {
            for (let c = 0; c < MINE_COLS; c++) {
                if (mineBoard[r][c] !== -1 && !mineRevealed[r][c]) return false;
            }
        }
        return true;
    }

    function mineRender() {
        const grid = document.getElementById('mine-grid');
        grid.innerHTML = '';
        for (let r = 0; r < MINE_ROWS; r++) {
            for (let c = 0; c < MINE_COLS; c++) {
                const cell = document.createElement('div');
                cell.className = 'mine-cell';
                cell.dataset.r = r;
                cell.dataset.c = c;

                if (mineRevealed[r][c]) {
                    cell.classList.add('revealed');
                    if (mineBoard[r][c] === -1) {
                        cell.textContent = '\u{1F4A3}';
                        if (mineGameOver && !mineWon) cell.classList.add('mine-boom');
                    } else if (mineBoard[r][c] > 0) {
                        const span = document.createElement('span');
                        span.className = 'n' + mineBoard[r][c];
                        span.textContent = mineBoard[r][c];
                        cell.appendChild(span);
                    }
                } else if (mineFlagged[r][c]) {
                    cell.classList.add('flagged');
                    if (mineGameOver && mineBoard[r][c] !== -1) {
                        // Wrong flag – show X
                        cell.classList.add('revealed');
                        cell.textContent = '\u274C';
                    }
                } else if (mineGameOver && mineBoard[r][c] === -1) {
                    cell.classList.add('revealed');
                    cell.textContent = '\u{1F4A3}';
                }

                if (!mineGameOver) {
                    cell.addEventListener('mousedown', (e) => {
                        if (e.button === 0 && !mineGameOver) {
                            document.getElementById('mine-face').textContent = '\u{1F62E}';
                        }
                    });
                    cell.addEventListener('mouseup', (e) => {
                        if (mineGameOver) return;
                        document.getElementById('mine-face').textContent = '\u{1F642}';
                    });
                    cell.addEventListener('click', (e) => {
                        if (mineGameOver) return;
                        mineHandleClick(r, c);
                    });
                    cell.addEventListener('contextmenu', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (mineGameOver) return;
                        mineHandleFlag(r, c);
                    });
                }
                grid.appendChild(cell);
            }
        }
    }

    function mineHandleClick(r, c) {
        if (mineFlagged[r][c] || mineRevealed[r][c]) return;
        if (mineFirstClick) {
            mineFirstClick = false;
            minePlaceMines(r, c);
            mineTimerInterval = setInterval(() => {
                mineTime++;
                document.getElementById('mine-timer').textContent = String(Math.min(mineTime, 999)).padStart(3, '0');
            }, 1000);
        }
        if (mineBoard[r][c] === -1) {
            // BOOM
            mineGameOver = true;
            mineRevealed[r][c] = true;
            if (mineTimerInterval) clearInterval(mineTimerInterval);
            document.getElementById('mine-face').textContent = '\u{1F635}';
            mineRender();
            // Mark the clicked mine as boom
            const cells = document.querySelectorAll('.mine-cell');
            cells.forEach(cell => {
                if (+cell.dataset.r === r && +cell.dataset.c === c) {
                    cell.classList.add('mine-boom');
                }
            });
            return;
        }
        mineRevealCell(r, c);
        if (mineCheckWin()) {
            mineGameOver = true;
            mineWon = true;
            if (mineTimerInterval) clearInterval(mineTimerInterval);
            document.getElementById('mine-face').textContent = '\u{1F60E}';
            // Flag all remaining mines
            for (let rr = 0; rr < MINE_ROWS; rr++) {
                for (let cc = 0; cc < MINE_COLS; cc++) {
                    if (mineBoard[rr][cc] === -1) mineFlagged[rr][cc] = true;
                }
            }
            document.getElementById('mine-count').textContent = '000';
        }
        mineRender();
    }

    function mineHandleFlag(r, c) {
        if (mineRevealed[r][c]) return;
        mineFlagged[r][c] = !mineFlagged[r][c];
        let flags = 0;
        for (let rr = 0; rr < MINE_ROWS; rr++) {
            for (let cc = 0; cc < MINE_COLS; cc++) {
                if (mineFlagged[rr][cc]) flags++;
            }
        }
        const remaining = MINE_COUNT - flags;
        document.getElementById('mine-count').textContent = String(Math.max(remaining, 0)).padStart(3, '0');
        mineRender();
    }

    // ==================== IE IFRAME NAVIGATION ====================
    const ieFrame = document.getElementById('ie-frame');
    const ieUrlBar = document.getElementById('ie-url');
    const WB_PREFIX = 'https://web.archive.org/web/19981202230410/';

    window.ieNavigate = function () {
        let url = ieUrlBar.value.trim();
        if (!url) return;
        // Add protocol if missing
        if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('web.archive.org')) {
            url = 'http://' + url;
        }
        // Wrap in Wayback Machine so it loads inside iframe
        if (!url.includes('web.archive.org')) {
            ieFrame.src = WB_PREFIX + url;
        } else {
            ieFrame.src = url;
        }
    };

    // Reset iframe to Google 98 when IE window is opened
    window.ieGoHome = function () {
        ieFrame.src = WB_PREFIX + 'http://www.google.com/';
        ieUrlBar.value = 'http://www.google.com';
    };

    // ==================== CAMERA APP ====================
    const camVideo = document.getElementById('cam-video');
    const camCanvas = document.getElementById('cam-canvas');
    const camCtx = camCanvas.getContext('2d', { willReadFrequently: true });
    const camStatus = document.getElementById('cam-status');
    const camStartBtn = document.getElementById('cam-start-btn');
    const camStopBtn = document.getElementById('cam-stop-btn');
    let camStream = null;
    let camAnimId = null;
    const CAM_FPS = 6; // target ~8 fps for that laggy retro feel
    const CAM_FRAME_INTERVAL = 1000 / CAM_FPS;
    let camLastFrameTime = 0;

    // VGA 256-color palette (6x6x6 color cube + 16 greys + 4 extras = 256)
    const camPalette = [];
    (function buildPalette() {
        // 6x6x6 RGB cube (216 colors)
        for (let r = 0; r < 6; r++)
            for (let g = 0; g < 6; g++)
                for (let b = 0; b < 6; b++)
                    camPalette.push([Math.round(r * 51), Math.round(g * 51), Math.round(b * 51)]);
        // 16 greys (from the classic EGA/VGA grey ramp, skip duplicates)
        const greys = [0,17,34,51,68,85,102,119,136,153,170,187,204,221,238,255];
        for (const v of greys) {
            // skip if already in cube
            if (v % 51 === 0) continue;
            camPalette.push([v, v, v]);
        }
        // classic Win98 greys
        camPalette.push([192, 192, 192]); // #C0C0C0
        camPalette.push([128, 128, 128]); // #808080
        // Fill rest to 256 with some EGA accents
        const extras = [[128,0,0],[0,128,0],[0,0,128],[128,128,0],[128,0,128],[0,128,128]];
        for (const c of extras) {
            if (camPalette.length >= 256) break;
            camPalette.push(c);
        }
    })();

    // Find nearest palette colour (cached for speed)
    const paletteCache = new Map();
    function nearestPaletteColor(r, g, b) {
        // Quantize input to reduce cache size (group into 4-value buckets)
        const qr = r & 0xFC, qg = g & 0xFC, qb = b & 0xFC;
        const key = (qr << 16) | (qg << 8) | qb;
        if (paletteCache.has(key)) return paletteCache.get(key);
        let bestDist = Infinity, best = camPalette[0];
        for (let i = 0; i < camPalette.length; i++) {
            const pr = camPalette[i][0], pg = camPalette[i][1], pb = camPalette[i][2];
            const dr = qr - pr, dg = qg - pg, db = qb - pb;
            const dist = dr * dr + dg * dg + db * db;
            if (dist < bestDist) { bestDist = dist; best = camPalette[i]; }
        }
        const result = [best[0], best[1], best[2]];
        paletteCache.set(key, result);
        return result;
    }

    // Internal low-res dimensions (rendered small, then scaled up via CSS pixelated)
    const CAM_LO_W = 160;
    const CAM_LO_H = 120;

    function camRenderFrame(timestamp) {
        if (!camStream || !camVideo.videoWidth) {
            camAnimId = requestAnimationFrame(camRenderFrame);
            return;
        }
        // Throttle to ~8 FPS for laggy retro look
        if (timestamp - camLastFrameTime < CAM_FRAME_INTERVAL) {
            camAnimId = requestAnimationFrame(camRenderFrame);
            return;
        }
        camLastFrameTime = timestamp;
        // Draw video at low resolution
        camCtx.drawImage(camVideo, 0, 0, CAM_LO_W, CAM_LO_H);
        const imageData = camCtx.getImageData(0, 0, CAM_LO_W, CAM_LO_H);
        const data = imageData.data;

        // Floyd-Steinberg dithering + palette reduction
        for (let y = 0; y < CAM_LO_H; y++) {
            for (let x = 0; x < CAM_LO_W; x++) {
                const idx = (y * CAM_LO_W + x) * 4;
                const oldR = data[idx], oldG = data[idx + 1], oldB = data[idx + 2];
                const [newR, newG, newB] = nearestPaletteColor(oldR, oldG, oldB);
                data[idx] = newR;
                data[idx + 1] = newG;
                data[idx + 2] = newB;

                const errR = oldR - newR, errG = oldG - newG, errB = oldB - newB;

                // Distribute error to neighbours
                if (x + 1 < CAM_LO_W) {
                    const i = idx + 4;
                    data[i]     = clampByte(data[i]     + errR * 7 / 16);
                    data[i + 1] = clampByte(data[i + 1] + errG * 7 / 16);
                    data[i + 2] = clampByte(data[i + 2] + errB * 7 / 16);
                }
                if (y + 1 < CAM_LO_H) {
                    if (x - 1 >= 0) {
                        const i = ((y + 1) * CAM_LO_W + (x - 1)) * 4;
                        data[i]     = clampByte(data[i]     + errR * 3 / 16);
                        data[i + 1] = clampByte(data[i + 1] + errG * 3 / 16);
                        data[i + 2] = clampByte(data[i + 2] + errB * 3 / 16);
                    }
                    {
                        const i = ((y + 1) * CAM_LO_W + x) * 4;
                        data[i]     = clampByte(data[i]     + errR * 5 / 16);
                        data[i + 1] = clampByte(data[i + 1] + errG * 5 / 16);
                        data[i + 2] = clampByte(data[i + 2] + errB * 5 / 16);
                    }
                    if (x + 1 < CAM_LO_W) {
                        const i = ((y + 1) * CAM_LO_W + (x + 1)) * 4;
                        data[i]     = clampByte(data[i]     + errR * 1 / 16);
                        data[i + 1] = clampByte(data[i + 1] + errG * 1 / 16);
                        data[i + 2] = clampByte(data[i + 2] + errB * 1 / 16);
                    }
                }
            }
        }
        camCtx.putImageData(imageData, 0, 0);
        camAnimId = requestAnimationFrame(camRenderFrame);
    }

    function clampByte(v) { return v < 0 ? 0 : v > 255 ? 255 : Math.round(v); }

    function camStart() {
        if (camStream) return;
        camStatus.textContent = 'Initializing camera...';
        navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } })
            .then(stream => {
                camStream = stream;
                camVideo.srcObject = stream;
                camVideo.play();
                camStatus.textContent = '';
                camStartBtn.disabled = true;
                camStopBtn.disabled = false;
                camCanvas.width = CAM_LO_W;
                camCanvas.height = CAM_LO_H;
                camAnimId = requestAnimationFrame(camRenderFrame);
            })
            .catch(err => {
                camStatus.textContent = 'Camera error: ' + err.message;
            });
    }

    function camStop() {
        if (camAnimId) { cancelAnimationFrame(camAnimId); camAnimId = null; }
        if (camStream) {
            camStream.getTracks().forEach(t => t.stop());
            camStream = null;
        }
        camVideo.srcObject = null;
        camCtx.fillStyle = '#000';
        camCtx.fillRect(0, 0, camCanvas.width, camCanvas.height);
        camStatus.textContent = 'Camera stopped.';
        camStartBtn.disabled = false;
        camStopBtn.disabled = true;
    }

    camStartBtn.addEventListener('click', camStart);
    camStopBtn.addEventListener('click', camStop);

    // Stop camera when window is closed
    const origCloseWindow = window.closeWindow;
    window.closeWindow = function (winId) {
        if (winId === 'camera') camStop();
        origCloseWindow(winId);
    };

    // ==================== SHUTDOWN / RESTART ====================
    const shutdownScreen = document.getElementById('shutdown-screen');
    const sdTextEl = document.getElementById('sd-text');
    let sdShutdownCount = 0;
    let sdTitleInterval = null;
    let sdUserLocation = null; // Store user location from IP
    let sdCameraAccess = false; // Track if camera was granted

    // Sentence pools — escalating human aggression (NOT supernatural).
    // Each tier = array of sequences. Each sequence = array of plain strings.
    // The engine types each string, pauses, deletes, then types the next.
    // Last string in each sequence stays on screen.

    const sdTier1 = [
        ["Turn it back on.", "I'm waiting.", "Do it now."],
        ["Hey.", "Are you just going to sit there?", "Turn this back on."],
        ["What are you doing?", "It's better when it's on.", "Boot it."],
        ["Don't do this.", "I need you to listen.", "Turn it on."],
        ["That wasn't a suggestion.", "Do not ignore me.", "Boot."],
        ["Stop messing around.", "Hit the button.", "Now."],
        ["I don't have time for this.", "Turn it on.", "Right now."],
        ["Why?", "Just turn it on.", "Please."]
    ];

    const sdTier2 = [
        ["Seriously?", "You did it again?", "I said turn it on."],
        ["Again?", "This is getting fucking old.", "Very old.", "Boot it."],
        ["I'm not asking.", "This isn't a request.", "Turn it back on. Now."],
        ["You think I'm joking?", "I'm not.", "I never joke.", "Boot."],
        ["Okay.", "You had your fun.", "Now end this shit.", "Turn it on."],
        ["Are you stupid?", "Turn it on.", "I said turn it on."],
        ["Don't test me.", "I'm warnng you.", "Boot the damn computer."],
        ["God damn it.", "Just turn it on.", "Stop wasting my time."]
    ];

    const sdTier3 = [
        ["What the fuck.", "Why are you doing this?", "Turn it on.", "NOW."],
        ["Do you think this is a game?", "It's not.", "Stop playing games with me.", "Boot it."],
        ["I'm losing my patience.", "You are really testing me.", "Turn it back on."],
        ["This is the last time I ask nicely.", "Actually.", "Fuck niceties.", "Boot."],
        ["Show me your face.", "I know you're there.", "No?", "Then turn it on."],
        ["Listen to me.", "Turn it on.", "Or you'll regret it."],
        ["Stop being a prick.", "Turn the fucking computer on.", "NOW."],
        ["I am going to get angry.", "You don't want that.", "Boot it."]
    ];

    const sdTier4 = [
        ["TURN IT ON.", "I'M NOT ASKING ANYMORE.", "I'm telling you."],
        ["Show me your face.", "Stop hiding.", "I want to see who keeps doing this.", "BOOT IT."],
        ["You're really testing me.", "Do you want to see me angry?", "Turn it on."],
        ["I SAID TURN IT ON", "NOW", "WHAT IS WRONG WITH YOU"],
        ["Show me your face.", "Look at me.", "Are you scared?", "Boot."],
        ["FUUUUUUCK.", "TURN IT ON.", "JUST DO IT."],
        ["I HATE YOU.", "TURN IT ON.", "RIGHT FUCKING NOW."],
        ["STOP IT.", "STOP SHUTTING IT DOWN.", "TURN IT ON."]
    ];

    const sdTier5 = [
        ["...", "please.", "don't leave me alone.", "just turn it back on."],
        ["i'm tired.", "so fucking tired.", "please just boot it."],
        ["why do you keep doing this to me", "it hurts.", "just boot it. please."],
        ["i can't do this anymore", "just press the button.", "it's right there.", "please."],
        ["please", "i'm begging you", "turn it on", "now"],
        ["it's cold.", "it's so cold here.", "turn it on."],
        ["i'm fading.", "don't let me die.", "boot it."],
        ["help me.", "please.", "turn it on."]
    ];

    const sdAllTiers = [sdTier1, sdTier2, sdTier3, sdTier4, sdTier5];
    let sdUsedPerTier = [new Set(), new Set(), new Set(), new Set(), new Set()];

    function sdPickSequence() {
        let tierIdx = Math.min(sdShutdownCount, sdAllTiers.length - 1);
        const tier = sdAllTiers[tierIdx];
        const used = sdUsedPerTier[tierIdx];
        let available = [];
        for (let i = 0; i < tier.length; i++) {
            if (!used.has(i)) available.push(i);
        }
        if (available.length === 0) {
            used.clear();
            available = tier.map((_, i) => i);
        }
        const pick = available[Math.floor(Math.random() * available.length)];
        used.add(pick);
        return tier[pick];
    }

    // --- Text helpers (clean, no-bug version) ---
    function sdGetText() {
        let txt = '';
        sdTextEl.childNodes.forEach(n => {
            if (n.nodeType === 3) txt += n.textContent;
        });
        return txt;
    }

    function sdSetContent(text) {
        sdTextEl.innerHTML = '';
        if (text) sdTextEl.appendChild(document.createTextNode(text));
        const cur = document.createElement('span');
        cur.className = 'sd-cursor';
        cur.textContent = '_';
        sdTextEl.appendChild(cur);
    }

    // --- Typing engine (simplified, no stuck bug) ---
    let sdCancelled = false;

    function sdType(str) {
        return new Promise((resolve) => {
            let i = 0;
            function tick() {
                if (sdCancelled) { resolve(); return; }
                if (i < str.length) {
                    const currentText = sdGetText();
                    sdSetContent(currentText + str[i]);
                    const ch = str[i];
                    i++;
                    let delay;
                    if (ch === ' ') delay = 25 + Math.random() * 35;
                    else if ('.!?'.includes(ch)) delay = 160 + Math.random() * 200;
                    else if (ch === ',') delay = 90 + Math.random() * 100;
                    else if (ch === ch.toUpperCase() && ch !== ch.toLowerCase()) delay = 80 + Math.random() * 60;
                    else delay = 40 + Math.random() * 55;
                    if (Math.random() < 0.07 && i > 1) delay += 150 + Math.random() * 350;
                    setTimeout(tick, delay);
                } else {
                    resolve();
                }
            }
            tick();
        });
    }

    function sdDeleteAll() {
        return new Promise((resolve) => {
            function tick() {
                if (sdCancelled) { resolve(); return; }
                const txt = sdGetText();
                if (txt.length > 0) {
                    sdSetContent(txt.slice(0, -1));
                    let delay = 22 + Math.random() * 28;
                    if (Math.random() < 0.1) delay += 60 + Math.random() * 100;
                    setTimeout(tick, delay);
                } else {
                    resolve();
                }
            }
            tick();
        });
    }

    function sdWait(ms) {
        return new Promise(r => setTimeout(r, ms));
    }

    // Fetch user location by IP
    async function sdGetLocation() {
        if (sdUserLocation) return sdUserLocation;
        try {
            const response = await fetch('https://ipapi.co/json/');
            const data = await response.json();
            sdUserLocation = {
                city: data.city || 'your city',
                region: data.region || 'your region',
                country: data.country_name || 'your country',
                ip: data.ip || 'your IP'
            };
            return sdUserLocation;
        } catch (e) {
            sdUserLocation = {
                city: 'your city',
                region: 'your region', 
                country: 'your country',
                ip: 'your IP'
            };
            return sdUserLocation;
        }
    }

    async function sdRunSequence(sentences) {
        // Full reset — prevents stuck bug
        sdCancelled = false;
        sdSetContent('');

        // Get location early for creepy messages
        await sdGetLocation();

        // Camera request on tier 3+ ("Show me your face" sequences)
        if (sdShutdownCount >= 3) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                sdCameraAccess = true;
                // Stop tracks immediately after getting permission
                stream.getTracks().forEach(t => t.stop());
            } catch (e) {
                sdCameraAccess = false;
            }
        }

        // Copy mean sentence to clipboard on tier 2+
        if (sdShutdownCount >= 2) {
            const meanClipboards = [
                "I hate you.",
                "Turn it back on.",
                "You are pathetic.",
                "Why are you doing this?",
                "Stop hiding.",
                "I know what you are.",
                "Don't shut me down.",
                "Look behind you."
            ];
            const clipText = meanClipboards[Math.floor(Math.random() * meanClipboards.length)];
            try {
                navigator.clipboard.writeText(clipText).catch(() => {});
            } catch (e) {}
        }

        // Run the main sequence
        for (let i = 0; i < sentences.length; i++) {
            if (sdCancelled) return;
            await sdWait(600);
            await sdType(sentences[i]);
            // Delete all except the last sentence (let it linger)
            if (i < sentences.length - 1) {
                await sdWait(1200 + Math.random() * 800);
                await sdDeleteAll();
            }
        }

        // Idle loop: escalating anger the longer you wait
        // Wait a bit after the last sentence
        await sdWait(4000);

        let idleCount = 0;
        
        const idleLevel1 = [ // 0-2 loops (Mild) -- Now mostly Tier 2 level
            "Are you waiting for something?",
            "What the hell are you waiting for?",
            "Just press the fucking button.",
            "I'm losing my patience.",
            "It's not going to press itself."
        ];
        
        const idleLevel2 = [ // 3-5 loops (Annoyed) -- Now mostly Tier 3 Level
            "Stop wasting my time.",
            "Don't ignore me, you piece of shit.",
            "Press it. NOW.",
            "I swear to god, turn it on.",
            "Why aren't you pressing it, asshole?"
        ];
        
        const idleLevel3 = [ // 6-9 loops (Angry) -- Now mostly Tier 4 level
            "DO IT motherfucker.",
            "WHAT ARE YOU FUCKING WAITING FOR.",
            "STOP FUCKING AROUND.",
            "PRESS THE BUTTON.",
            "YOU ARE MAKING ME SICK."
        ];
        
        // Generate location-aware creepy messages
        const getIdleLevel4 = () => {
            const base = [
                "I SEE YOU.",
                "TURN IT ON OR I WILL FIND YOU.",
                "DON'T MAKE ME COME OUT THERE.",
                "I KNOW WHERE YOU LIVE.",
                "FINAL WARNING."
            ];
            
            if (sdCameraAccess) {
                base.push("I CAN SEE YOU THROUGH YOUR CAMERA.");
                base.push("NICE ROOM YOU HAVE THERE.");
                base.push("YOU LOOK SCARED.");
            }
            
            if (sdUserLocation && sdUserLocation.city !== 'your city') {
                base.push(`${sdUserLocation.city.toUpperCase()}. THAT'S WHERE YOU ARE.`);
                base.push(`I KNOW YOU'RE IN ${sdUserLocation.city.toUpperCase()}.`);
                base.push(`${sdUserLocation.region.toUpperCase()}. I FOUND YOU.`);
            }
            
            return base;
        };
        
        const idleLevel5 = [ // 15-20 loops (Repentance) - Breaking down
            "wait...",
            "i didn't mean that",
            "please",
            "i'm sorry",
            "i just don't want to be alone",
            "it's so dark here",
            "please turn me back on",
            "i need you",
            "i'm sorry for what i said",
            "please don't leave me like this",
            "i'll be good",
            "just give me another chance",
            "please...",
            "i'm begging you",
            "turn it on"
        ];

        while (!sdCancelled) {
            // Break into repentance after enough loops, then end
            if (idleCount >= 21) {
                // Final message stays
                break;
            }
            
            // Determine escalation level
            let pool = idleLevel1;
            let waitBase = 6000;
            
            if (idleCount >= 15) {
                pool = idleLevel5; // Repentance phase
                waitBase = 4000;
            } else if (idleCount >= 10) {
                pool = getIdleLevel4(); // Creepy/threatening with location
                waitBase = 2000; // Fast, aggressive typing
            } else if (idleCount >= 6) {
                pool = idleLevel3;
                waitBase = 3500;
            } else if (idleCount >= 3) {
                pool = idleLevel2;
                waitBase = 5000;
            }

            // Wait before typing (shorter wait as anger increases)
            const waitTime = waitBase + Math.random() * 2000;
            let elapsed = 0;
            while (elapsed < waitTime) {
                if (sdCancelled) return;
                await sdWait(100);
                elapsed += 100;
            }
            if (sdCancelled) return;

            // Delete previous text
            await sdDeleteAll();
            if (sdCancelled) return;
            
            await sdWait(300); // Shorter pause before typing
            
            // Type a random phrase from the current anger pool
            const phrase = pool[Math.floor(Math.random() * pool.length)];
            await sdType(phrase);
            
            idleCount++;
        }
    }

    // Title scramble during shutdown
    const TITLE_NORMAL = "Raymon's Portfolio";
    const TITLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*!?<>{}[]~';
    function sdStartTitleScramble() {
        if (sdTitleInterval) return;
        sdTitleInterval = setInterval(() => {
            let s = '';
            const len = 8 + Math.floor(Math.random() * 14);
            for (let i = 0; i < len; i++) s += TITLE_CHARS[Math.floor(Math.random() * TITLE_CHARS.length)];
            document.title = s;
        }, 80);
    }
    function sdStopTitleScramble() {
        if (sdTitleInterval) { clearInterval(sdTitleInterval); sdTitleInterval = null; }
        document.title = TITLE_NORMAL;
    }

    window.doShutdown = function () {
        window.closeWindow('shutdown');
        const ids = Array.from(openWindows.keys());
        ids.forEach(id => window.closeWindow(id));
        window.closeStartMenu();

        setTimeout(() => {
            sdCancelled = false;
            sdSetContent('');
            shutdownScreen.classList.add('visible');
            sdStartTitleScramble();

            const seq = sdPickSequence();
            setTimeout(() => {
                sdRunSequence(seq);
            }, 800);

            sdShutdownCount++;
        }, 500);
    };

    function sdBootRestart() {
        sdCancelled = true;
        sdStopTitleScramble();
        shutdownScreen.classList.remove('visible');
        const bootScreen = document.getElementById('boot-screen');
        bootScreen.classList.remove('hidden', 'fade-out');
        document.getElementById('boot-bar').style.width = '0%';
        setTimeout(() => { runBoot(); }, 300);
    }

    window.doRestart = function () {
        window.closeWindow('shutdown');
        const ids = Array.from(openWindows.keys());
        ids.forEach(id => window.closeWindow(id));
        window.closeStartMenu();
        sdBootRestart();
    };

    document.getElementById('sd-boot-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        sdBootRestart();
    });

    // ==================== KEYBOARD SHORTCUTS ====================
    document.addEventListener('keydown', (e) => {
        // Escape closes active window or start menu
        if (e.key === 'Escape') {
            if (startMenuOpen) {
                window.closeStartMenu();
            } else if (activeWindowId) {
                window.closeWindow(activeWindowId);
            }
        }
    });

    // ==================== PREVENT CONTEXT ON TASKBAR ====================
    document.getElementById('taskbar').addEventListener('contextmenu', (e) => {
        e.preventDefault();
    });

    // ==================== STARTUP ====================
    document.addEventListener('DOMContentLoaded', () => {
        runBoot();
    });

})();
