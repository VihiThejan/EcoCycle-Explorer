import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { NetworkTest } from '@/utils/networkTest';

export const NetworkDebugger: React.FC = () => {
  const [results, setResults] = useState<string[]>([]);
  const [testing, setTesting] = useState(false);
  
  const addResult = (message: string) => {
    setResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };
  
  const runNetworkTest = async () => {
    setTesting(true);
    addResult('🔍 Starting network tests...');
    
    try {
      const result = await NetworkTest.runFullTest();
      addResult(`Test completed: ${result.success ? '✅ SUCCESS' : '❌ FAILED'}`);
      addResult(result.details);
      
      if (!result.success) {
        Alert.alert(
          'Network Test Failed', 
          'Please check:\n1. Server is running\n2. Server listens on 0.0.0.0\n3. Windows Firewall allows port 4000'
        );
      }
    } catch (error) {
      addResult(`❌ Test error: ${error}`);
    } finally {
      setTesting(false);
    }
  };
  
  const testManualURL = async () => {
    addResult('🔍 Testing manual URL...');
    try {
      const response = await fetch('http://192.168.142.1:4000/api/alive');
      addResult(`Manual test: ${response.ok ? '✅ SUCCESS' : '❌ FAILED'} (${response.status})`);
    } catch (error) {
      addResult(`❌ Manual test failed: ${error}`);
    }
  };
  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔧 Network Debugger</Text>
      <Text style={styles.subtitle}>IP: 192.168.142.1:4000</Text>
      
      <View style={styles.buttons}>
        <TouchableOpacity 
          style={[styles.button, testing && styles.buttonDisabled]} 
          onPress={runNetworkTest}
          disabled={testing}
        >
          <Text style={styles.buttonText}>
            {testing ? '🔄 Testing...' : '🧪 Run Network Test'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.button} onPress={testManualURL}>
          <Text style={styles.buttonText}>🌐 Test Manual URL</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.clearButton]} 
          onPress={() => setResults([])}
        >
          <Text style={styles.buttonText}>🗑️ Clear</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.results}>
        {results.map((result, index) => (
          <Text key={index} style={styles.resultText}>{result}</Text>
        ))}
        
        {results.length === 0 && (
          <Text style={styles.placeholderText}>
            Tap "Run Network Test" to check connectivity
          </Text>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 12,
    margin: 5,
    borderRadius: 8,
    minWidth: 100,
  },
  buttonDisabled: {
    backgroundColor: '#999',
  },
  clearButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 12,
  },
  results: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  resultText: {
    fontSize: 12,
    marginBottom: 5,
    fontFamily: 'monospace',
    lineHeight: 18,
  },
  placeholderText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 20,
  },
});