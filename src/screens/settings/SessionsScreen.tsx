import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Text, Icon } from '@rneui/themed';
import { useTheme } from '../../context/ThemeContext';
import settingsService from '../../services/settingsService';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { showMessage } from 'react-native-flash-message';

interface Session {
  id: string;
  deviceName: string;
  deviceType: string;
  location: string;
  lastActive: string;
  isCurrentSession: boolean;
}

const SessionsScreen = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [terminatingId, setTerminatingId] = useState<string | null>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const response = await settingsService.getActiveSessions();
      setSessions(response);
    } catch (error) {
      showMessage({
        message: 'Error loading sessions',
        type: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTerminateSession = async (sessionId: string) => {
    try {
      setTerminatingId(sessionId);
      await settingsService.terminateSession(sessionId);
      setSessions(sessions.filter(session => session.id !== sessionId));
      showMessage({
        message: 'Session terminated successfully',
        type: 'success',
      });
    } catch (error) {
      showMessage({
        message: 'Failed to terminate session',
        type: 'danger',
      });
    } finally {
      setTerminatingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
    },
    header: {
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#262626' : '#E5E5E5',
    },
    headerText: {
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
    },
    description: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      marginTop: 8,
    },
    content: {
      padding: 16,
    },
    sessionCard: {
      backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
      borderRadius: 8,
      padding: 16,
      marginBottom: 16,
    },
    sessionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    deviceIcon: {
      marginRight: 12,
    },
    deviceInfo: {
      flex: 1,
    },
    deviceName: {
      fontSize: 16,
      fontFamily: 'Roobert-Medium',
      color: isDark ? '#F4F4F5' : '#262626',
    },
    deviceType: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      marginTop: 2,
    },
    sessionDetails: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#404040' : '#E5E5E5',
    },
    locationContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    locationText: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      marginLeft: 4,
    },
    lastActiveText: {
      fontSize: 12,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
    },
    currentSession: {
      backgroundColor: isDark ? '#1a365d' : '#ebf5ff',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 4,
      marginLeft: 8,
    },
    currentSessionText: {
      fontSize: 12,
      fontFamily: 'Roobert-Medium',
      color: '#2196F3',
    },
    terminateButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#2a2a2a' : '#F4F4F5',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: '#EF4444',
    },
    terminateText: {
      fontSize: 14,
      fontFamily: 'Roobert-Regular',
      color: '#EF4444',
      marginLeft: 4,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    emptyText: {
      fontSize: 16,
      fontFamily: 'Roobert-Regular',
      color: isDark ? '#A3A3A3' : '#525252',
      textAlign: 'center',
    },
  });

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType.toLowerCase()) {
      case 'mobile':
        return 'cellphone';
      case 'tablet':
        return 'tablet';
      case 'desktop':
        return 'desktop-classic';
      default:
        return 'devices';
    }
  };

  const formatLastActive = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    return date.toLocaleDateString();
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Active Sessions</Text>
        <Text style={styles.description}>
          Manage your active login sessions across different devices
        </Text>
      </View>

      <View style={styles.content}>
        {sessions.length > 0 ? (
          sessions.map((session) => (
            <View key={session.id} style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <Icon
                  name={getDeviceIcon(session.deviceType)}
                  type="material-community"
                  size={24}
                  color={isDark ? '#F4F4F5' : '#262626'}
                  style={styles.deviceIcon}
                />
                <View style={styles.deviceInfo}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.deviceName}>{session.deviceName}</Text>
                    {session.isCurrentSession && (
                      <View style={styles.currentSession}>
                        <Text style={styles.currentSessionText}>Current</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.deviceType}>{session.deviceType}</Text>
                </View>
              </View>

              <View style={styles.sessionDetails}>
                <View>
                  <View style={styles.locationContainer}>
                    <Icon
                      name="map-marker"
                      type="material-community"
                      size={16}
                      color={isDark ? '#A3A3A3' : '#525252'}
                    />
                    <Text style={styles.locationText}>{session.location}</Text>
                  </View>
                  <Text style={styles.lastActiveText}>
                    Last active: {formatLastActive(session.lastActive)}
                  </Text>
                </View>

                {!session.isCurrentSession && (
                  <TouchableOpacity
                    style={styles.terminateButton}
                    onPress={() => handleTerminateSession(session.id)}
                    disabled={terminatingId === session.id}
                  >
                    {terminatingId === session.id ? (
                      <ActivityIndicator size="small" color="#EF4444" />
                    ) : (
                      <>
                        <Icon
                          name="logout"
                          type="material-community"
                          size={16}
                          color="#EF4444"
                        />
                        <Text style={styles.terminateText}>Terminate</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              No active sessions found
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default SessionsScreen;
