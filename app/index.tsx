import React from 'react'
import { SafeAreaView, StyleSheet, Text } from 'react-native'

const index = () => {
  return (
        <SafeAreaView style={{flex:1,justifyContent:'center',alignItems:'center'}}>
      <Text style={styles.word}>Nano Banana Hackathon
      </Text>
    </SafeAreaView>
  )
}

export default index

const styles = StyleSheet.create({
  word:{
    fontSize:30,
    color:'blue'
  }
})