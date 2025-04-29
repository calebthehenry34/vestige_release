import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, useTheme } from '@rneui/themed';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';

interface Requirement {
  label: string;
  test: (password: string) => boolean;
}

interface Props {
  password: string;
}

const PasswordRequirements: React.FC<Props> = ({ password }) => {
  const { themeMode } = useTheme();
  const requirements: Requirement[] = [
    {
      label: 'At least 8 characters long',
      test: (pass) => pass.length >= 8,
    },
    {
      label: 'Contains uppercase letter',
      test: (pass) => /[A-Z]/.test(pass),
    },
    {
      label: 'Contains lowercase letter',
      test: (pass) => /[a-z]/.test(pass),
    },
    {
      label: 'Contains number',
      test: (pass) => /[0-9]/.test(pass),
    },
    {
      label: 'Contains special character',
      test: (pass) => /[!@#$%^&*(),.?":{}|<>]/.test(pass),
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Password Requirements:</Text>
      {requirements.map((req, index) => (
        <View key={index} style={styles.requirementRow}>
          <Icon
            name={req.test(password) ? 'check-circle' : 'circle-outline'}
            size={16}
            color={
              req.test(password) ? theme.colors.success : theme.colors.grey3
            }
            style={styles.icon}
          />
          <Text
            style={[
              styles.requirementText,
              {
                color: req.test(password)
                  ? theme.colors.grey0
                  : theme.colors.grey3,
              },
            ]}
          >
            {req.label}
          </Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 15,
    paddingHorizontal: 10,
  },
  title: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  icon: {
    marginRight: 8,
  },
  requirementText: {
    fontSize: 13,
  },
});

export default PasswordRequirements;
