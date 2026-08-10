import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import SafeScreen from '../../components/SafeScreen';

const TERMS_CONDITIONS = `Terms & Conditions – Placely

Last Updated: January 2025

By using Placely ("the App"), you agree to the following terms:

1. Usage
Placely is designed for students to access campus-related features securely. You agree not to misuse or attempt to disrupt app functionality.

2. Accounts
You are responsible for:
• Maintaining the confidentiality of login credentials.
• Ensuring your account is used only by you.

3. Restrictions
You agree NOT to:
• Reverse-engineer, modify, or copy the app.
• Use the app for unauthorized academic access.
• Share your login details.

4. Limitation of Liability
We are not responsible for:
• Data loss due to device issues.
• Misuse of your account.
• Server downtime or maintenance periods.

5. Changes to Terms
We may update these terms and will notify users through the app.

6. Contact
Need help?
Email: devsplacely@gmail.com

© 2025 Placely. All rights reserved.`;

export default function TermsConditionsScreen() {
  const { theme } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
       paddingTop: 30,
    },
    scrollContent: {
      padding: 16,
      paddingBottom: 80,
    },
    text: {
      fontSize: 14,
      color: theme.textLight,
      lineHeight: 24,
      fontFamily: 'Courier',
    },
  });

  return (
    <SafeScreen>
      <ScrollView style={styles.container}>
        <View style={styles.scrollContent}>
          <Text style={styles.text}>{TERMS_CONDITIONS}</Text>
        </View>
      </ScrollView>
    </SafeScreen>
  );
}