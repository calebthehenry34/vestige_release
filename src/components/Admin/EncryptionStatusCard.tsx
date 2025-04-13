import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import adminService from '../../services/adminService';

interface EncryptionStatusCardProps {
  status: 'up' | 'down' | 'degraded' | 'unknown';
  lastChecked: string | null;
  details?: string;
  colors: {
    text: string;
    background: string;
    card: string;
    border: string;
    primary: string;
    secondary: string;
    success: string;
    warning: string;
    danger: string;
    info: string;
  };
  onRefresh: () => Promise<void>;
  isChecking: boolean;
  onChangeFrequency?: () => void;
}

const EncryptionStatusCard: React.FC<EncryptionStatusCardProps> = ({
  status,
  lastChecked,
  details,
  colors,
  onRefresh,
  isChecking,
  onChangeFrequency
}) => {
  const [infoModalVisible, setInfoModalVisible] = useState(false);

  // Get status color based on status
  const getStatusColor = (status: 'up' | 'down' | 'degraded' | 'unknown') => {
    switch (status) {
      case 'up': return colors.success;
      case 'down': return colors.danger;
      case 'degraded': return colors.warning;
      case 'unknown': 
      default: return colors.secondary;
    }
  };
  
  // Get status icon based on status
  const getStatusIcon = (status: 'up' | 'down' | 'degraded' | 'unknown') => {
    switch (status) {
      case 'up': return 'checkmark-circle';
      case 'down': return 'close-circle';
      case 'degraded': return 'warning';
      case 'unknown': 
      default: return 'help-circle';
    }
  };

  const statusColor = getStatusColor(status);
  const statusIcon = getStatusIcon(status);
  const statusText = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <>
      <View style={[styles.card, { 
        backgroundColor: colors.card, 
        borderColor: statusColor,
        borderLeftWidth: 4
      }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Encryption System Status
          </Text>
          <TouchableOpacity onPress={() => setInfoModalVisible(true)}>
            <Ionicons name="information-circle-outline" size={20} color={colors.secondary} />
          </TouchableOpacity>
        </View>
        
        <View style={styles.statusRow}>
          <Ionicons
            name={statusIcon}
            size={32}
            color={statusColor}
          />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {statusText}
          </Text>
          
          <View style={styles.actionButtons}>
            {onChangeFrequency && (
              <TouchableOpacity
                style={[styles.actionButton, { 
                  backgroundColor: colors.secondary,
                  marginRight: 8
                }]}
                onPress={onChangeFrequency}
              >
                <Ionicons name="time-outline" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.primary }]}
              onPress={onRefresh}
              disabled={isChecking}
            >
              {isChecking ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="refresh-outline" size={20} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>
        </View>
        
        {lastChecked && (
          <Text style={[styles.lastCheckedText, { color: colors.secondary }]}>
            Last checked: {lastChecked}
          </Text>
        )}
        
        {details && status !== 'up' && (
          <Text style={[styles.detailsText, { color: colors.secondary }]}>
            Details: {details}
          </Text>
        )}
        
        <Text style={[styles.scheduleInfo, { color: colors.secondary }]}>
          Automated check runs every 12 hours
        </Text>
      </View>
      
      {/* Info Modal */}
      <Modal
        visible={infoModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setInfoModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                About Encryption System
              </Text>
              <TouchableOpacity onPress={() => setInfoModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <Text style={[styles.modalText, { color: colors.text }]}>
              The Encryption System health check verifies the functionality of the AES-256 encryption implementation used to protect sensitive data.
            </Text>
            
            <Text style={[styles.modalSubtitle, { color: colors.primary }]}>
              What it checks:
            </Text>
            <View style={styles.bulletList}>
              <Text style={[styles.bulletItem, { color: colors.text }]}>
                • Availability and configuration of encryption keys
              </Text>
              <Text style={[styles.bulletItem, { color: colors.text }]}>
                • Proper functioning of encryption/decryption operations
              </Text>
              <Text style={[styles.bulletItem, { color: colors.text }]}>
                • Compatibility with the current system environment
              </Text>
            </View>
            
            <Text style={[styles.modalSubtitle, { color: colors.primary }]}>
              Status meanings:
            </Text>
            <View style={styles.statusList}>
              <View style={styles.statusItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                <Text style={[styles.statusItemText, { color: colors.text }]}>
                  <Text style={{ fontWeight: 'bold' }}>Up:</Text> Encryption is functioning correctly
                </Text>
              </View>
              <View style={styles.statusItem}>
                <Ionicons name="warning" size={20} color={colors.warning} />
                <Text style={[styles.statusItemText, { color: colors.text }]}>
                  <Text style={{ fontWeight: 'bold' }}>Degraded:</Text> Encryption has minor issues but is still operational
                </Text>
              </View>
              <View style={styles.statusItem}>
                <Ionicons name="close-circle" size={20} color={colors.danger} />
                <Text style={[styles.statusItemText, { color: colors.text }]}>
                  <Text style={{ fontWeight: 'bold' }}>Down:</Text> Encryption system is not functioning
                </Text>
              </View>
              <View style={styles.statusItem}>
                <Ionicons name="help-circle" size={20} color={colors.secondary} />
                <Text style={[styles.statusItemText, { color: colors.text }]}>
                  <Text style={{ fontWeight: 'bold' }}>Unknown:</Text> Status cannot be determined
                </Text>
              </View>
            </View>
            
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.primary }]}
              onPress={() => setInfoModalVisible(false)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    margin: 16,
    borderRadius: 8,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  statusText: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
    marginLeft: 12,
  },
  actionButtons: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    width: 40,
    height: 40,
  },
  lastCheckedText: {
    fontSize: 12,
    marginTop: 4,
  },
  detailsText: {
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
  scheduleInfo: {
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
    textAlign: 'right',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    borderRadius: 12,
    padding: 20,
    maxWidth: 500,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalText: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 16,
  },
  modalSubtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  bulletList: {
    marginBottom: 16,
  },
  bulletItem: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  statusList: {
    marginBottom: 20,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  statusItemText: {
    fontSize: 14,
    marginLeft: 8,
  },
  modalButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default EncryptionStatusCard;
