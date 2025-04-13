import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { lightColors, darkColors } from '../AdminDashboardScreen';
import HealthCheckDashboard from '../../../components/Admin/HealthCheckDashboard';

// Tabs for the System screen
enum SystemTabSection {
  HEALTH = 'HEALTH',
  MAINTENANCE = 'MAINTENANCE',
  CONFIG = 'CONFIG',
}

interface SystemTabProps {
  colors: typeof lightColors | typeof darkColors;
}

const SystemTab: React.FC<SystemTabProps> = ({ colors }) => {
  const [activeTab, setActiveTab] = useState<SystemTabSection>(SystemTabSection.HEALTH);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Tab Header */}
      <View style={[styles.tabHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === SystemTabSection.HEALTH && [styles.activeTabButton, { borderColor: colors.primary }]
          ]}
          onPress={() => setActiveTab(SystemTabSection.HEALTH)}
        >
          <Ionicons
            name="pulse-outline"
            size={20}
            color={activeTab === SystemTabSection.HEALTH ? colors.primary : colors.secondary}
          />
          <Text
            style={[
              styles.tabButtonText,
              { color: activeTab === SystemTabSection.HEALTH ? colors.primary : colors.secondary }
            ]}
          >
            Health
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === SystemTabSection.MAINTENANCE && [styles.activeTabButton, { borderColor: colors.primary }]
          ]}
          onPress={() => setActiveTab(SystemTabSection.MAINTENANCE)}
        >
          <Ionicons
            name="construct-outline"
            size={20}
            color={activeTab === SystemTabSection.MAINTENANCE ? colors.primary : colors.secondary}
          />
          <Text
            style={[
              styles.tabButtonText,
              { color: activeTab === SystemTabSection.MAINTENANCE ? colors.primary : colors.secondary }
            ]}
          >
            Maintenance
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === SystemTabSection.CONFIG && [styles.activeTabButton, { borderColor: colors.primary }]
          ]}
          onPress={() => setActiveTab(SystemTabSection.CONFIG)}
        >
          <Ionicons
            name="settings-outline"
            size={20}
            color={activeTab === SystemTabSection.CONFIG ? colors.primary : colors.secondary}
          />
          <Text
            style={[
              styles.tabButtonText,
              { color: activeTab === SystemTabSection.CONFIG ? colors.primary : colors.secondary }
            ]}
          >
            Config
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <ScrollView style={styles.contentContainer}>
        {activeTab === SystemTabSection.HEALTH ? (
          <HealthCheckDashboard colors={colors} />
        ) : activeTab === SystemTabSection.MAINTENANCE ? (
          <View style={[styles.comingSoonContainer, { backgroundColor: colors.card }]}>
            <Ionicons name="construct-outline" size={48} color={colors.secondary} />
            <Text style={[styles.comingSoonText, { color: colors.text }]}>
              Maintenance Tools Coming Soon
            </Text>
            <Text style={[styles.comingSoonSubtext, { color: colors.secondary }]}>
              Tools for database maintenance, cache clearing, and system optimization 
              will be available here in a future update.
            </Text>
          </View>
        ) : (
          <View style={[styles.comingSoonContainer, { backgroundColor: colors.card }]}>
            <Ionicons name="settings-outline" size={48} color={colors.secondary} />
            <Text style={[styles.comingSoonText, { color: colors.text }]}>
              System Configuration Coming Soon
            </Text>
            <Text style={[styles.comingSoonSubtext, { color: colors.secondary }]}>
              System-wide configuration settings and environment variables 
              management will be available here in a future update.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingHorizontal: 16,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabButton: {
    borderBottomWidth: 2,
  },
  tabButtonText: {
    marginLeft: 4,
    fontWeight: '500',
    fontSize: 14,
  },
  contentContainer: {
    flex: 1,
  },
  comingSoonContainer: {
    margin: 16,
    padding: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comingSoonText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  comingSoonSubtext: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default SystemTab;
