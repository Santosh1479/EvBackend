import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import SafeScreen from '../../components/SafeScreen';

const ABOUT_TEXT = `About Placely

Placely is a modern placement platform designed to connect students, colleges, and opportunities in one unified ecosystem. It simplifies the entire campus placement process — from discovering opportunities to managing recruitment workflows.

Placely empowers students to explore opportunities, apply seamlessly, and track their placement journey, while enabling colleges to efficiently manage drives, student data, and recruitment activities.

Our platform brings together like-minded individuals, institutions, and career opportunities — creating a smarter, more connected placement experience.

Our Mission
To simplify and digitize campus placements by making the process efficient, transparent, and accessible for every student and institution.

What We Do
• Enable students to apply and track placement opportunities  
• Help colleges manage placement drives with ease  
• Streamline communication between students and placement teams  
• Build a structured and scalable placement ecosystem  

Why Placely
• Simple and intuitive platform  
• Designed for real-world college placement workflows  
• Scalable for growing institutions  
• Focused on efficiency and clarity  

Placely is built with the vision of transforming how campus placements are managed and experienced.

© 2025 Placely. All rights reserved.`;

export default function AboutScreen() {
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
          <Text style={styles.text}>{ABOUT_TEXT}</Text>
        </View>
      </ScrollView>
    </SafeScreen>
  );
}