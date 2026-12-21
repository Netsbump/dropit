import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';

import enAdmin from './locales/en/admin.json';
import enAthletes from './locales/en/athletes.json';
import enAuth from './locales/en/auth.json';
import en from './locales/en/common.json';
import enComplex from './locales/en/complex.json';
import enDashboard from './locales/en/dashboard.json';
import enExercise from './locales/en/exercise.json';
import enHelp from './locales/en/help.json';
import enLibrary from './locales/en/library.json';
import enOnboarding from './locales/en/onboarding.json';
import enOrganization from './locales/en/organization.json';
import enPlanning from './locales/en/planning.json';
import enPrivacy from './locales/en/privacy.json';
import enProfile from './locales/en/profile.json';
import enWorkout from './locales/en/workout.json';
import frAdmin from './locales/fr/admin.json';
import frAthletes from './locales/fr/athletes.json';
import frAuth from './locales/fr/auth.json';
import fr from './locales/fr/common.json';
import frComplex from './locales/fr/complex.json';
import frDashboard from './locales/fr/dashboard.json';
import frExercise from './locales/fr/exercise.json';
import frHelp from './locales/fr/help.json';
import frLibrary from './locales/fr/library.json';
import frOnboarding from './locales/fr/onboarding.json';
import frOrganization from './locales/fr/organization.json';
import frPlanning from './locales/fr/planning.json';
import frPrivacy from './locales/fr/privacy.json';
import frProfile from './locales/fr/profile.json';
import frWorkout from './locales/fr/workout.json';

export const defaultNS = 'common';
export const resources = {
  en: {
    common: en,
    athletes: enAthletes,
    planning: enPlanning,
    auth: enAuth,
    admin: enAdmin,
    exercise: enExercise,
    onboarding: enOnboarding,
    profile: enProfile,
    privacy: enPrivacy,
    workout: enWorkout,
    complex: enComplex,
    help: enHelp,
    dashboard: enDashboard,
    organization: enOrganization,
    library: enLibrary,
  },
  fr: {
    common: fr,
    athletes: frAthletes,
    planning: frPlanning,
    auth: frAuth,
    admin: frAdmin,
    exercise: frExercise,
    onboarding: frOnboarding,
    profile: frProfile,
    privacy: frPrivacy,
    workout: frWorkout,
    complex: frComplex,
    help: frHelp,
    dashboard: frDashboard,
    organization: frOrganization,
    library: frLibrary,
  },
} as const;

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    defaultNS,
    resources,
    lng: 'fr', // langue par défaut
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false, // React gère déjà l'échappement
    },
  });

//i18n.changeLanguage('en');

// Re-export hooks and utilities that components will need
export { useTranslation } from 'react-i18next';
export default i18n;
