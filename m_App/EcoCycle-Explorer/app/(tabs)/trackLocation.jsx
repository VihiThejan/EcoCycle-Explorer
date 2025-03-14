import { Button, StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { router } from 'expo-router'

const trackLocation = () => {
  return (
    <View style={styles.container}>
      <Text>trackLocation</Text>
      <Button title="Go to Map" onPress={() => router.push("/VoiceNavigation")} />
    </View>
  )
}

export default trackLocation

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        backgroundColor: '#fff',
        display: 'flex',
        height: '100%',
        
    }
})