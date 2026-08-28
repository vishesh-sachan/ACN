# Contributing to ACN (After Call Notify)

Thank you for your interest in contributing to **ACN (After Call Notify)**! We welcome contributions from developers of all backgrounds.

---

## 🛠️ Development Setup

### 1. Fork & Clone
```bash
git clone https://github.com/YOUR_USERNAME/acn.git
cd acn
npm install
```

### 2. Run TypeScript Check
```bash
npx tsc --noEmit
```

### 3. Run Native Development Build
To compile and test on a physical Android device or emulator with telephony capabilities:
```bash
npx expo run:android
```

---

## 📐 Project Conventions

### Code Style
- **TypeScript**: Strict typing enabled. No implicit `any`.
- **Kotlin**: Follow Kotlin official coding conventions. Use coroutines with `Dispatchers.IO` for database and networking operations.
- **UI Design**: Strictly adhere to the Apple Live Activity / Dark Titanium design tokens defined in `src/constants/theme.ts`.

### Commit Messages
We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:
* `feat:` A new feature
* `fix:` A bug fix
* `docs:` Documentation only changes
* `refactor:` Code change that neither fixes a bug nor adds a feature
* `test:` Adding missing tests
* `chore:` Changes to the build process or auxiliary tools

---

## 🌿 Submitting a Pull Request

1. Create a descriptive branch: `git checkout -b feat/your-feature-name`
2. Make your changes and test on an Android device.
3. Ensure `npx tsc --noEmit` passes with 0 errors.
4. Commit your changes with a conventional commit message.
5. Push to your branch and open a Pull Request against the `main` branch.
