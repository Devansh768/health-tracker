import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const resources = {
  en: {
    translation: {
      appName: "Health Tracker",
      login: "Login",
      register: "Register",
      email: "Email",
      password: "Password",
      name: "Name",
      logout: "Logout",
      dashboard: "Dashboard",
      vitals: "Vitals",
      heartRate: "Heart rate (BPM)",
      breathRate: "Breathing (RPM)",
      reports: "Reports",
      addReport: "Add report",
      reportType: "Type (e.g. blood report)",
      title: "Title",
      reportDate: "Report date",
      notes: "Notes",
      medications: "Medications",
      addMedication: "Add medication",
      dosage: "Dosage",
      times: "Times (HH:MM, comma separated)",
      save: "Save",
      language: "Language",
      notificationEnabled: "Notifications enabled",
      enableNotifications: "Enable notifications",
      nextDose: "Next dose"
    }
  },
  hi: {
    translation: {
      appName: "हेल्थ ट्रैकर",
      login: "लॉगिन",
      register: "रजिस्टर",
      email: "ईमेल",
      password: "पासवर्ड",
      name: "नाम",
      logout: "लॉगआउट",
      dashboard: "डैशबोर्ड",
      vitals: "वाइटल्स",
      heartRate: "हार्ट रेट (BPM)",
      breathRate: "सांस (RPM)",
      reports: "रिपोर्ट्स",
      addReport: "रिपोर्ट जोड़ें",
      reportType: "प्रकार (जैसे ब्लड रिपोर्ट)",
      title: "शीर्षक",
      reportDate: "रिपोर्ट तारीख",
      notes: "नोट्स",
      medications: "दवाइयाँ",
      addMedication: "दवा जोड़ें",
      dosage: "डोज़",
      times: "समय (HH:MM, कॉमा से अलग)",
      save: "सेव",
      language: "भाषा",
      notificationEnabled: "नोटिफिकेशन चालू है",
      enableNotifications: "नोटिफिकेशन चालू करें",
      nextDose: "अगली खुराक"
    }
  },
  te: {
    translation: {
      appName: "హెల్త్ ట్రాకర్",
      login: "లాగిన్",
      register: "రిజిస్టర్",
      email: "ఇమెయిల్",
      password: "పాస్‌వర్డ్",
      name: "పేరు",
      logout: "లాగౌట్",
      dashboard: "డ్యాష్‌బోర్డ్",
      vitals: "వైటల్స్",
      heartRate: "హార్ట్ రేట్ (BPM)",
      breathRate: "శ్వాస (RPM)",
      reports: "రిపోర్టులు",
      addReport: "రిపోర్ట్ జోడించండి",
      reportType: "రకం (ఉదా: బ్లడ్ రిపోర్ట్)",
      title: "శీర్షిక",
      reportDate: "రిపోర్ట్ తేదీ",
      notes: "నోట్స్",
      medications: "మందులు",
      addMedication: "మందు జోడించండి",
      dosage: "మోతాదు",
      times: "సమయాలు (HH:MM, కామాతో)",
      save: "సేవ్",
      language: "భాష",
      notificationEnabled: "నోటిఫికేషన్లు ప్రారంభం",
      enableNotifications: "నోటిఫికేషన్లు ప్రారంభించండి",
      nextDose: "తదుపరి మోతాదు"
    }
  }
};

i18n.use(initReactI18next).init({
  resources,
  lng: localStorage.getItem("lang") || "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false }
});

export default i18n;

