const beat=(target,label,speaker,lines,action='',shot='')=>({target,label,speaker,lines,action,shot});
export const stories=[
 {title:'The wedding at Cana',place:'Cana · Galilee',time:'Afternoon',look:'day',intro:'A wedding fills the courtyard with music. Mary wants to speak with you.',start:[0,15],cast:[['Mary',-4,8],['Steward',5,-1],['Guest',-7,-3]],props:[['Jars',-3,-4],['Cup',4,-5]],beats:[
 beat('Mary','Speak with Mary','Mary',['They have no more wine.','Can you help the family?'],'','portrait'),
 beat('Steward','Speak with the steward','Steward',['Our guests are still celebrating. The servants need something to serve.']),
 beat('Jars','Fill the stone jars','Jesus',['Fill the jars with water.','The servants fill each vessel to the brim.'],'fill','detail'),
 beat('Jars','Transform the water','Jesus',['The water in the jars becomes wine.'],'miracle','detail'),
 beat('Cup','Offer a cup to the steward','Steward',['You have kept the good wine until now!'],'serve','portrait'),
 beat('Guest','Join the celebration','Guest',['Come, celebrate with us. This family has been given a wonderful gift.'],'celebrate','wide')
 ],ending:'The wedding continues, and the disciples see the sign.'},
 {title:'The miraculous catch',place:'Sea of Galilee · Shore',time:'Dawn',look:'dawn',intro:'Two fishermen are mending their nets after a long, empty night.',start:[0,15],cast:[['Simon',-5,5],['Andrew',5,-4]],props:[['Nets',-4,-5],['Boat',3,-11]],beats:[
 beat('Simon','Listen to Simon','Simon',['Master, we worked all night and caught nothing.']),
 beat('Nets','Inspect the empty nets','Jesus',['Let us take the nets out again.'],'inspect','detail'),
 beat('Boat','Board the fishing boat','Jesus',['Put out into deep water and let down the nets.'],'board','wide'),
 beat('Nets','Cast the nets','Jesus',['The fishermen lower the nets. A great catch gathers beneath the surface.'],'catch','detail'),
 beat('Andrew','Call for help','Andrew',['Simon! Help us pull them in. The nets are full!'],'serve','portrait'),
 beat('Simon','Hear Simon’s response','Simon',['Depart from me, Lord, for I am a sinful man.','Do not be afraid. From now on you will catch people.'],'celebrate','wide')
 ],ending:'The fishermen bring their boats ashore and follow Jesus.'},
 {title:'Bread for the crowd',place:'Galilee · Hillside',time:'Late afternoon',look:'gold',intro:'A crowd has gathered on the hillside. The day is fading and the people are hungry.',start:[0,15],cast:[['Child',-5,5],['Disciple',5,1],['Guest',-7,-5]],props:[['Basket',-3,-2],['Table',4,-7]],beats:[
 beat('Disciple','Speak with the disciple','Disciple',['The people need food. Where could we find enough?']),
 beat('Child','Listen to the child','Child',['I have five loaves and two fish. You may have them.'],'','portrait'),
 beat('Basket','Receive the food','Jesus',['Bring the loaves and fish here.'],'bread','detail'),
 beat('Guest','Ask the people to sit','Jesus',['Have the people sit down in groups.'],'sit','wide'),
 beat('Table','Bless and share the bread','Jesus',['Jesus gives thanks and breaks the bread. The disciples carry it to the people.'],'multiply','detail'),
 beat('Disciple','Gather the remaining baskets','Disciple',['Everyone has eaten. There are baskets of pieces left over!'],'celebrate','wide')
 ],ending:'The crowd is satisfied, and the disciples gather what remains.'},
 {title:'Peace on the water',place:'Sea of Galilee · Night',time:'Moonlit night',look:'night',intro:'Night falls over the lake. A wind rises around the small fishing boat.',start:[0,15],cast:[['Peter',-4,5],['Disciple',4,-5]],props:[['Boat',0,-12],['Rope',-3,-9]],beats:[
 beat('Peter','Listen to Peter','Peter',['The wind is rising. We should get to the boat!']),
 beat('Rope','Secure the rope','Jesus',['Hold the rope steady while we board.'],'inspect','detail'),
 beat('Boat','Board the boat','Peter',['Lord, save us! The waves are filling the boat.'],'board','wide'),
 beat('Disciple','Hear the frightened disciple','Disciple',['The wind is pushing us across the lake!']),
 beat('Boat','Calm the storm','Jesus',['Peace. Be still.','The wind falls silent and the waves settle.'],'calm','wide'),
 beat('Peter','Talk with Peter','Peter',['Who is this, that even the wind and waves obey?'],'celebrate','portrait')
 ],ending:'The lake lies quiet under the moon.'},
 {title:'Lazarus, come out',place:'Bethany · Judea',time:'Morning',look:'dawn',intro:'Martha and Mary mourn their brother. Walk with them to the tomb.',start:[0,15],cast:[['Martha',-4,7],['Mary',5,1]],props:[['Tomb',0,-12],['Stone',3,-10]],beats:[
 beat('Martha','Speak with Martha','Martha',['Lord, if you had been here, my brother would not have died.','Your brother will rise again.'],'','portrait'),
 beat('Mary','Listen to Mary','Mary',['Lord, if you had been here, he would still be with us.'],'','portrait'),
 beat('Tomb','Approach the tomb','Jesus',['Jesus weeps with the grieving family.'],'mourn','wide'),
 beat('Stone','Ask for the stone to be moved','Jesus',['Take away the stone.'],'stone','detail'),
 beat('Tomb','Call Lazarus forth','Jesus',['Father, I thank you for hearing me.','Lazarus, come out!'],'rise','wide'),
 beat('Martha','Reunite with the family','Martha',['He is alive! Let us go to him.'],'celebrate','portrait')
 ],ending:'Lazarus returns to his family, and many believe.'}
];
