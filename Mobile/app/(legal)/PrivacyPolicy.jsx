import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import SafeScreen from '../../components/SafeScreen';

const PRIVACY_POLICY = `Privacy Policy for Placely

Last Updated: January 2025

Placely ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your information.

1. Information We Collect
• Account Information: Name, email, student ID, or other login details.
• Usage Data: App actions, device type, and crash logs.
• Authentication Data: Tokens stored securely using encrypted storage.

2. How We Use Information
We use your information to:
• Provide secure login and access.
• Improve app features and performance.
• Maintain user authentication.
• Enhance user experience.

3. Data Storage & Security
• Tokens are stored using AES-256 encrypted storage.
• No sensitive data is shared with third-party advertisers.

4. Sharing of Information
We do not sell or share your personal information with any third parties, except:
• When required by law.
• For essential services like server hosting.

5. Your Rights
You may:
• Request deletion of your account.
• Request clarification of stored information.

6. Contact Us
If you have questions, contact us at:
devsplacely@gmail.com

© 2025 Placely. All rights reserved.`;

export default function PrivacyPolicyScreen() {
  const { theme } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
       paddingTop: 30,
    },
    scrollContent: {
      padding: 16,
      paddingBottom: 32,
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
          <Text style={styles.text}>{PRIVACY_POLICY}</Text>
        </View>
      </ScrollView>
    </SafeScreen>
  );
}