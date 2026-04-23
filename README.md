# dsa.amberbisht.me

### A Professional High-Performance Coding Practice Platform

![Platform Screenshot](image.png)

`dsa.amberbisht.me` is a high-density, professional coding environment mirroring the experience of top-tier competitive programming platforms. Designed for serious developers, it provides a distraction-free workspace to master algorithms and data structures through real-world execution.

---

## 🚀 Key Features

### 1. **LeetCode-Style Professional IDE**
- **3-Pane Split-Screen Layout**: Description, high-performance Code Editor, and Integrated Terminal/Testcase tabs all in one view.
- **Structured Parameter UI**: No more raw stdin formatting. Enter inputs like `nums = [2,7,11,15]` and `target = 9` just like LeetCode.
- **Glassmorphic Design**: A modern, emerald-themed interface optimized for long practice sessions.

### 2. **Advanced Execution Engine**
- **Solution Class Pattern**: Write only the core logic. Our hidden driver code handles the heavy lifting of I/O.
- **Docker-Isolated Runner**: Submissions are compiled and executed in a secure, resource-capped Docker container with no network access.
- **Real-time Feedback**: Instant results for test cases with runtime and memory usage metrics.

### 3. **Developer-First Catalog**
- **High-Density Problem List**: A clean, scannable table of problems with status tracking and category filtering.
- **Admin Suite**: Built-in tools for uploading and managing problems with custom test case support.

---

## 🛠️ Technical Architecture

- **Frontend**: Next.js 16 (App Router) with Monaco Editor.
- **API**: Express.js with Prisma ORM.
- **Execution Worker**: BullMQ + Redis for robust asynchronous job processing.
- **Database**: PostgreSQL for persistent problem and submission data.
- **Runner**: Isolated C++ execution environment (GCC 13) within Docker.

---

## 🏁 Getting Started

### Prerequisites
- Docker & Docker Compose
- Node.js 18+

### Quick Start
1.  **Environment Setup**:
    ```bash
    cp .env.example .env
    ```
    Fill in your `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and other secrets.

2.  **Launch Infrastructure**:
    ```bash
    docker compose up --build
    ```

3.  **Local Development**:
    ```bash
    npm install
    npm run dev
    ```

Visit `http://localhost:3000` to start practicing!

---

## 🔒 Security & Safety
- **Host Protection**: User code never touches the host system.
- **Resource Capping**: Strict memory and CPU limits prevent malicious or inefficient code from impacting performance.
- **Submission Gating**: Redis-backed rate limiting ensures platform stability.

---
Created with ❤️ by [Amber Bisht](https://amberbisht.me)
