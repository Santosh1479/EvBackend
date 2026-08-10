import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import Topbar from '../components/topbar';
import { termsAndConditions } from '../constants/termsContent';

export default function TermsCondition() {
  const { theme } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Topbar name="Terms & Conditions" />
      <ScrollView className="flex-1 px-4 py-4">
        <Text style={{ color: theme.text, fontSize: 14, lineHeight: 22 }}>
          {termsAndConditions}
        </Text>
      </ScrollView>
    </View>
  );
}