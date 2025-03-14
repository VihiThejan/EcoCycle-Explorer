import { StyleSheet, Text, View } from 'react-native'
import React from 'react'

export default function testing() {
  return (
    <View>
      <Text style={styles.header}>testing</Text>
    </View>
  )
}

const styles = StyleSheet.create({
    header:{
        color: 'red',
        fontSize: 30
    }
})