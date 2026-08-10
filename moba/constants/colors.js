// 🎨 Professional, distinct themes with light + dark variants

export const THEMES = {
  // 🌙 Base structure reference palette (your provided professional set)
  // default: {
  //   background: "#312C51",   // Deep navy-purple background
  //   primary: "#48426D",      // Card / container background
  //   accent: "#F0C38E",       // Warm highlight (used for buttons, emphasis)
  //   highlight: "#F1AA9B",    // Soft peach-pink for highlights
  //   text: "#FFFFFF",         // Main white text
  //   textLight: "#E6E6E6",    // Slightly muted white
  //   card: "#3A345C",         // Inner card background (a bit lighter than background)
  //   border: "#5A5480",       // Subtle border
  //   success: "#A4D96C",      // Calm green for success states
  //   expense: "#F87171",      // Soft red for warnings
  //   shadow: "rgba(0, 0, 0, 0.3)", // Consistent shadow for depth

  // },
  // // 🌙 1. Midnight Plum – Elegant dark professional base
  // dark: {
  //   background: "#2B244D",  // Deep plum-indigo
  //   primary: "#3A345C",     // Main container / card
  //   accent: "#F0C38E",      // Warm highlight (buttons, links)
  //   highlight: "#F1AA9B",   // Accent hover / secondary
  //   text: "#FFFFFF",        // White text
  //   textLight: "#E0E0E0",   // Muted white
  //   card: "#433A69",        // Slightly lighter inner background
  //   border: "#5B5583",      // Soft contrast border
  //   success: "#A4D96C",     // Subtle green
  //   expense: "#F87171",     // Soft red
  //   shadow: "rgba(0, 0, 0, 0.3)",
  // },

  // // 🌞 2. Ivory Dawn – Light modern professional mode
  // light: {
  //   background: "#F9FAFB",  // Clean soft white
  //   primary: "#FFFFFF",     // Card / container
  //   accent: "#F0C38E",      // Warm button highlight
  //   highlight: "#EFB085",   // Peachy accent
  //   text: "#1E1E2F",        // Deep neutral text
  //   textLight: "#5A5A70",   // Secondary text
  //   card: "#FFFFFF",        // Same as primary for seamless UI
  //   border: "#E0E0E5",      // Light subtle border
  //   success: "#7DBE56",     // Muted green
  //   expense: "#E35757",     // Gentle red
  //   shadow: "rgba(0, 0, 0, 0.08)",
  // },

  // // 🌊 3. Deep Ocean – Trustworthy blue corporate tone
  // ocean: {
  //   background: "#0F1B2D",
  //   primary: "#1A2942",
  //   accent: "#4CC9F0",
  //   highlight: "#A8DADC",
  //   text: "#FFFFFF",
  //   textLight: "#C7D3E1",
  //   card: "#213652",
  //   border: "#3D5674",
  //   success: "#A8E6CF",
  //   expense: "#FF6B6B",
  //   shadow: "rgba(0, 0, 0, 0.35)",
  // },

  // // 🌿 4. Forest Sage – Calm, balanced, organic
  // forest: {
  //   background: "#1E2E25",
  //   primary: "#304338",
  //   accent: "#C3E88D",
  //   highlight: "#E4EFCB",
  //   text: "#F5F5F5",
  //   textLight: "#DCE2DD",
  //   card: "#3B5142",
  //   border: "#58705E",
  //   success: "#A4D96C",
  //   expense: "#E57373",
  //   shadow: "rgba(0, 0, 0, 0.25)",
  // },

  // // ☀️ 5. Amber Clay – Warm, energetic but sophisticated
  // amber: {
  //   background: "#3A2A20",
  //   primary: "#54372A",
  //   accent: "#F0C38E",
  //   highlight: "#F6A56F",
  //   text: "#FFFFFF",
  //   textLight: "#E6E6E6",
  //   card: "#614235",
  //   border: "#7B5A4A",
  //   success: "#C0E68B",
  //   expense: "#F87171",
  //   shadow: "rgba(0, 0, 0, 0.3)",
  // },

  // // 🟣 6. Royal Violet – Luxurious, creative UI tone
  // violet: {
  //   background: "#231942",
  //   primary: "#372554",
  //   accent: "#D8B4E2",
  //   highlight: "#F1AA9B",
  //   text: "#FFFFFF",
  //   textLight: "#E4DDF2",
  //   card: "#413164",
  //   border: "#5A498A",
  //   success: "#B8E986",
  //   expense: "#F87171",
  //   shadow: "rgba(0, 0, 0, 0.35)",
  // },

  // // 🔵 7. Slate Blue – Modern and minimal for dashboards
  // slate: {
  //   background: "#1C2230",
  //   primary: "#2C3244",
  //   accent: "#9BB1FF",
  //   highlight: "#F0C38E",
  //   text: "#FFFFFF",
  //   textLight: "#D1D6E0",
  //   card: "#343C52",
  //   border: "#4C5570",
  //   success: "#A4D96C",
  //   expense: "#F87171",
  //   shadow: "rgba(0, 0, 0, 0.3)",
  // },

  // autumn: {
  //   background: "#2B1C10",    // Deep warm brown base
  //   primary: "#3E2615",       // Slightly lighter container
  //   accent: "#E99331",        // Vibrant orange accent
  //   highlight: "#F5B25E",     // Lighter highlight tone
  //   text: "#FFFFFF",          // Main white text
  //   textLight: "#E6D6C8",     // Muted warm white
  //   card: "#4B2F1B",          // Card tone slightly lifted
  //   border: "#5C3A25",        // Subtle brown border
  //   success: "#A4D96C",       // Balanced green
  //   expense: "#F87171",       // Soft red for alerts
  //   shadow: "rgba(0, 0, 0, 0.35)", // Deep warm shadow
  // },

  // royalrose: {
  //   background: "#2A102D",    // Deep maroon-purple backdrop
  //   primary: "#3A1840",       // Main container tone
  //   accent: "#FFC03D",        // Warm golden-orange accent
  //   highlight: "#FF6B6B",     // Bright red highlight
  //   text: "#E7EEFB",          // Very light text
  //   textLight: "#C8C0D8",     // Muted lavender-gray
  //   card: "#432344",          // Card slightly lifted from background
  //   border: "#5B3A5E",        // Purple-gray border
  //   success: "#B0E7A1",       // Gentle green
  //   expense: "#FF2525",       // Red warning color
  //   shadow: "rgba(0, 0, 0, 0.4)", // Deep purple-toned shadow
  // },

  // ------------------------------

  deep: {
    // Deep navy with purple undertones - sophisticated and modern
    background: "#0F1423",   // Rich dark blue background
    primary: "#1A233D",      // Elegant card background
    accent: "#7C3AED",       // Vibrant purple for buttons and emphasis
    highlight: "#F59E0B",    // Warm amber for highlights
    text: "#F8FAFC",         // Clean white text
    textLight: "#CBD5E1",    // Soft gray for secondary text
    card: "#1E293B",         // Elevated card background
    border: "#334155",       // Subtle borders
    success: "#10B981",      // Emerald green for success
    expense: "#EF4444",      // Coral red for warnings
    shadow: "rgba(15, 20, 35, 0.8)", // Deep shadows
    gradientStart: "#7C3AED", // Gradient start
    gradientEnd: "#F59E0B",   // Gradient end
  },

  luxury: {
    background: "#0F172A",   // Deep space blue
    primary: "#1E293B",      // Rich navy
    accent: "#F59E0B",       // Gold accent
    highlight: "#7C3AED",    // Royal purple
    text: "#F1F5F9",
    textLight: "#CBD5E1",
    card: "#1E293B",
    border: "#334155",
    success: "#10B981",
    expense: "#EF4444",
    shadow: "rgba(15, 23, 42, 0.9)",
  },

  modern: {
    background: "#111827",   // Charcoal background
    primary: "#1F2937",      // Dark gray cards
    accent: "#3B82F6",       // Electric blue
    highlight: "#8B5CF6",    // Vibrant purple
    text: "#F9FAFB",
    textLight: "#D1D5DB",
    card: "#1F2937",
    border: "#374151",
    success: "#10B981",
    expense: "#EF4444",
    shadow: "rgba(17, 24, 39, 0.8)",
  },

  elegant: {
    background: "#1E1B2E",   // Deep plum
    primary: "#2A2640",      // Rich purple
    accent: "#A78BFA",       // Soft lavender
    highlight: "#F472B6",    // Rose pink
    text: "#FAFAFA",
    textLight: "#E5E7EB",
    card: "#2A2640",
    border: "#4338CA",
    success: "#34D399",
    expense: "#F87171",
    shadow: "rgba(30, 27, 46, 0.85)",
  },
   default: {        // Pure white for the cleanest light mode
background: "#FFFFFF",         // Pure white for the cleanest light mode
  primary: "#0047FF",            // Pure Electric Blue (Your core brand color)
  accent: "#2563EB",             // Placely Logo Blue for buttons
  light: "#2563EB",              // Light Indigo for subtle highlights
  highlight: "#E6F0FF",          // Pale Ice Blue for secondary highlights/badges
  text: "#000000",               // Dark Black for main headers (highest contrast)
  textLight: "#0055FF",          // Pure Blue for subtext (keeps the "full blue" look)
  card: "#FFFFFF",               // White cards to stay sharp against the grid
  border: "#000000",             // Defined Blue shade for borders and dividers
  success: "#10B981",            // Modern emerald (high visibility)
  expense: "#D00000",            // Deep Red (works well with black and blue)
  shadow: "rgba(0, 71, 255, 0.1)", // Subtle BLUE-tinted shadow for a premium feel
  toastTopOffset: 90,
  },
  palette2: {
    background: "#EAF6FB",
    primary: "#69C5DF",       // blue tone
    accent: "#5ED0A8",        // green tone
    highlight: "#A3E4C4",     // light gradient green
    text: "#2F89C6",
    textLight: "#5ED0A8",
    card: "#FFFFFF",
    border: "#69C5DF",
    success: "#5ED0A8",
    expense: "#2F89C6",
    shadow: "rgba(105, 197, 223, 0.40)",
  },

  palette3: {
    background: "#171717",
    primary: "#FFFFFF",
    accent: "#EAEAEA",
    highlight: "#CECECE",
    text: "#FFFFFF",
    textLight: "#AFAFAF",
    card: "#171717",
    border: "#5A5A5A",
    success: "#EAEAEA",
    expense: "#CECECE",
    shadow: "rgba(0, 0, 0, 0.8)",
  },
 white: {
    background: "#0F172A",    // Deep navy blue
    primary: "#1E293B",       // Dark blue-gray
    accent: "#F4AD41",        // Same orange for consistency
    highlight: "#475569",     // Muted blue-gray
    text: "#F1F5F9",          // Light text
    textLight: "#94A3B8",     // Muted light text
    card: "#1E293B",          // Card background
    border: "#334155",        // Border color
    success: "#A0B6D1",       // Soft blue success
    expense: "#F4AD41",       // Same orange
    shadow: "rgba(0, 0, 0, 0.45)",
  },
  darkTheme: {
    background: "#E8F4FD",    // Very light blue
    primary: "#3B82F6",       // Bright blue
    accent: "#1E40AF",        // Deep blue
    highlight: "#60A5FA",     // Medium blue
    text: "#1E3A8A",          // Dark blue text
    textLight: "#6B7280",     // Gray secondary text
    card: "#FFFFFF",          // White cards
    border: "#DBEAFE",        // Light blue border
    success: "#10B981",       // Green for success
    expense: "#EF4444",       // Red for expenses
    shadow: "rgba(59, 130, 246, 0.25)",
  },

  moonlight: {
    background: "#0A0A0A",    // Pure black background
    primary: "#1A1A1A",       // Dark gray primary
    accent: "#FFFFFF",      //#474747
    black:"#000000",       // Pure white accent
    highlight: "#2A2A2A",     // Medium gray highlight
    text: "#FFFFFF",          // White text
    textLight: "#B3B3B3",     // Light gray secondary text
    card: "#1A1A1A",          // Dark gray cards
    border: "#333333",        // Medium gray borders
    success: "#4ADE80",       // Green success for visibility
    expense: "#FFFFFF",       // White for expenses
    shadow: "rgba(0, 0, 0, 0.60)",
     toastTopOffset: 90,
  },
};

// Default export (for backward compatibility)
export const COLORS = THEMES.default;

// Hook to get dynamic colors based on current theme
export const useDynamicColors = () => {
  const { theme } = useTheme();
  return theme;
};
