# HealthSense - Early Disease Detection System

## Overview

A graduation project: "Deep Learning–Enhanced System for Early Disease Identification." This is a full-stack mobile application built with Expo (React Native) and an Express API server.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **Mobile framework**: Expo (React Native) + Expo Router
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **State management**: React Context + AsyncStorage
- **Database**: PostgreSQL + Drizzle ORM (API server)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## App Structure

### Patient Features
- **Login / Register**: Secure authentication with JWT-style session
- **Home Screen**: Dashboard with greeting, quick actions, recent analysis, health tips
- **Symptom Chatbot**: Conversational AI chatbot UI where the patient describes symptoms in natural language. NLP keyword parser (`services/symptomParser.ts`) extracts symptoms, duration, and severity from free-text messages.
- **AI Disease Prediction**: Deep learning-powered prediction returning top-3 diseases with confidence scores
- **Results Screen**: Urgency banners (Monitor/Seek Advice/Urgent), expandable disease cards, confidence bars
- **History Screen**: Paginated list of past analyses with delete support
- **Nearby Hospitals**: List with call/directions, search, and open-now filter
- **Profile Screen**: Edit name/phone, consent toggles (store history, research sharing), sign out

### Admin Features
- **Admin Dashboard**: Stats cards (users, accuracy, cases), model info, recent activity
- **User Management**: List with search, activate/deactivate users
- **Taxonomy Management**: Diseases and symptoms tables with add/edit/delete + confirmation dialogs
- **Model Version Management**: View model versions, activate a model, upload new model
- **Audit Log Viewer**: Chronological logs with action-type filtering

## Demo Credentials
- **Patient**: sara@example.com / patient123
- **Admin**: admin@healthsense.ai / admin123

## Color Palette
- Primary: #0077CC (Blue - buttons, active elements)
- Secondary: #00A8A8 (Teal - highlights, admin)
- Background: #F7F9FC
- Success: #32C36C (low risk)
- Warning: #FFA726 (moderate risk)
- Danger: #E53935 (high/urgent risk)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Architecture Notes

The mobile app uses AsyncStorage for local persistence (no database required for first build). The prediction service uses a rule-based symptom-disease matching algorithm that simulates the deep learning model responses. All data is stored locally per user.

### Web compatibility
- Root layout wraps the Stack in a centered max-width 480px container on web so the mobile UI doesn't lean left in wider browsers.
- `utils/confirm.ts` provides a cross-platform confirmation dialog. On web it uses `window.confirm` because React Native's `Alert.alert` button callbacks don't work in `react-native-web`. All destructive actions (sign out, delete record, clear history, admin user/model/taxonomy actions) use this helper.

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
