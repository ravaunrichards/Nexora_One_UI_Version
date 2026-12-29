# NEXORA OS architecture

## Current implementation

The standalone application is a Vite + React + TypeScript single-page application. The desktop shell owns the desktop surface, open-window state, active-window selection, Start menu, taskbar, quick settings, and notification panel.

Application windows are registered in one typed application catalogue. The initial apps are Explorer, Settings, Notepad, Calculator, Task Manager, and About. The current Explorer is a virtual workspace, not a physical-disk browser. Notes and the selected edition are persisted in browser local storage when permitted.

## Edition model

The edition selector changes a shared shell theme and edition identity. It currently includes NEXORA 11, 10, 8, 7, and Classic. This is only the initial edition-profile mechanism; it does not yet implement every historical Windows generation or every edition-specific subsystem requested in the product specification.

Future edition work should use configuration profiles and capability manifests rather than duplicating the OS core. Keep user files, installed applications, and identity independent of the selected visual edition.

## TIKORA integration boundary

The standalone repository is kept separate from the existing TIKORA repository. A production integration must use TIKORA's existing authentication, profile, authorization, notification, and shared service contracts. Do not create a second identity provider or duplicate user database.

The TIKORA application has an existing feature-navigation architecture and existing standalone modules. Integration should follow its established feature bridge/module loading conventions. No production NEXORA route or embedded service URL is declared until an actual deployed URL and authenticated integration path are verified.

## Native companion boundary

A normal browser page cannot safely or generally perform physical shutdown/restart, unrestricted disk access, kernel driver installation, OS firewall configuration, or kernel-level antivirus. Those functions require platform-specific privileged software and explicit user consent. The web application must not imitate successful completion of operations it cannot perform.
