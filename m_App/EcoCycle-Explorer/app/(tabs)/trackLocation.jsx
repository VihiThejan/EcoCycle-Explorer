import { StyleSheet, Text, View } from 'react-native'
import React from 'react'

const trackLocation = () => {
  return (
    <View style={styles.container}>
      <Text>trackLocation</Text>
    </View>
  )
}

export default trackLocation

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#fff',
        display: 'flex',
        height: '100%',
        
    }
})