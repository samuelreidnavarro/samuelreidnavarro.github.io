boolean fifth;
boolean octaving;
boolean sixthing;
String sixth;
String octave;
String octavedown;

  String bass;
  String contra;
  String cantus;
  String tenor;



void setup()
{

   size(600, 400);
   rectMode(CENTER);
   noStroke();
 fifth = false;
 bass = ";";
 tenor = ";";
 contra = ";";
 cantus = ";";
 octaving = true;
}

void draw()
{
  background(255);
  stroke(0);
  fill(0);
  text("change cantus firmus note through the hexachord using the keyboard keys:", width/6, 280);
    text("A (ut) S (re) D (mi) F (fa) G (sol) H (la)", width/6, 300);
  String b = bass;
  String t = tenor;
  String c = contra;
  String s = cantus;
  text(("polyphonic result: "+"bassus: "+b+" tenor: "+t+ " contra: "+c+" cantus: "+s), width/3, height/1.2); 
 line(50, 50, 550, 50);
 line(50, 70, 550, 70);
 line(50, 90, 550, 90);
 line(50, 110, 550, 110);
 line(50, 130, 550, 130);
 stroke(200);
 line(50, 30, 550, 30);
 line(50, 150, 550, 150);
 stroke(0);
 line(50, 170, 550, 170);
 line(50, 190, 550, 190);
 line(50, 210, 550, 210);
 line(50, 230, 550, 230);
 line(50, 250, 550, 250);
 noStroke();
 fill(255,0,0);
   if (keyCode == 'A') {
     rect(width/2, 150, 10,10);
     stroke(0);
     line (width/2 - 30, 150, width/2 + 30, 150);
   }
   
   if (keyCode == 'S') {
     rect(width/2, 140, 10,10);
   }
   
   if (keyCode == 'D') {
     rect(width/2, 130, 10,10);
   }
   
   if (keyCode == 'F') {
     rect(width/2, 120, 10,10);
   }
   
   if (keyCode == 'G') {
     rect(width/2, 110, 10,10);
   }
   
   if (keyCode == 'H') {
     rect(width/2, 100, 10,10);
   }
   
   fill(0);
   
   if (bass == "A3") {
     rect(width/2, 170, 10,10);
   }
   
   if (bass == "F3") {
     rect(width/2, 190, 10,10);
   }
 
 if (bass == "G3") {
     rect(width/2, 180, 10,10);
   }
   if (bass == "Bb3") {
     rect(width/2, 160, 10,10);
   }
     if (bass == "C4") {
        rect(width/2, 150, 10,10);
     stroke(0);
     line (width/2 - 30, 150, width/2 + 30, 150);
   }
   
     if (bass == "D4") {
     rect(width/2, 140, 10,10);
   }
   
     if (bass == "Eb4") {
     rect(width/2, 130, 10,10);
   }
  if (bass == "E4") {
     rect(width/2, 130, 10,10);
   }
  if (bass == "F4") {
     rect(width/2, 120, 10,10);
   } 
   if (bass == "G4") {
     rect(width/2, 110, 10,10);
   }
   
     if (cantus == "A4") {
     rect(width/2, 100, 10,10);
   }
    if (cantus == "Bb4") {
     rect(width/2, 90, 10,10);
   }
    if (cantus == "C5") {
     rect(width/2, 80, 10,10);
   }
    if (cantus == "D5") {
     rect(width/2, 70, 10,10);
   }
    if (cantus == "Eb5") {
     rect(width/2, 60, 10,10);
   }
     if (cantus == "E5") {
     rect(width/2, 60, 10,10);
   }
    if (cantus == "F5") {
     rect(width/2, 50, 10,10);
   }
 if (cantus == "G5") {
     rect(width/2, 40, 10,10);
   }
    if (cantus == "A5") {
     rect(width/2, 30, 10,10);
   }
  
  if (contra == "E4") {
     rect(width/2, 130, 10,10);
   }
    if (contra == "F4") {
     rect(width/2, 120, 10,10);
   }
     if (contra == "G4") {
     rect(width/2, 110, 10,10);
   }
     if (contra == "A4") {
     rect(width/2, 100, 10,10);
   }
    if (contra == "Bb4") {
     rect(width/2, 90, 10,10);
   }
     if (contra == "C5") {
     rect(width/2, 80, 10,10);
   }
     if (contra == "D5") {
     rect(width/2, 70, 10,10);
   }
     if (contra == "E5") {
     rect(width/2, 60, 10,10);
   }
  
  
}

void keyPressed() {
  
  float begin = 0;
  float end = 1;
  String cantusinterval;
  String bassinterval;
  

  
 
  
  
  
  if (keyCode == 'A') {
    
    tenor = "C4";        
    sixth = "A4";
    octave = "C5";
    octavedown = "C3";
  
  float d = random (0,1);
  if (d < 0.99) {
    cantusinterval = sixth;
  } else {
    cantusinterval = octave;
  }
  
  float e = random (0,1);
  if (d < 0.99) {
    bassinterval = octavedown;
  } else {
    bassinterval = octave;
  }
  
    
    if (fifth) {
      bass = "A3";
      contra = "E4";
      cantus = cantusinterval;
      fifth = false;
    } else {
      bass = "F3";
      contra = "F4";
      cantus = cantusinterval;
      fifth = true;
    }
  
  
  
  }
  
  if (keyCode == 'S') {
    
    tenor = "D4";
    sixth = "Bb4";
    octave = "D5";
    
      float d = random (0,1);
  if (d < 0.99) {
    cantusinterval = sixth;
  } else {
    cantusinterval = octave;
  }
    
    if (fifth) {
      bass = "Bb3";
      contra = "F4";
      cantus = cantusinterval;
      fifth = false;
    } else {
      bass = "G3";
      contra = "G4";
      cantus = cantusinterval;
      fifth = true;
    }
  

  
  }
  
   if (keyCode == 'D') {
     
     tenor = "E4";
     sixth = "C5";
    octave = "E5";
    
      float d = random (0,1);
  if (d < 0.99) {
    cantusinterval = sixth;
  } else {
    cantusinterval = octave;
  }
    
    if (fifth) {
      bass = "C4";
      contra = "G4";
      cantus = cantusinterval;
      fifth = false;
    } else {
      bass = "A3";
      contra = "A4";
      cantus = cantusinterval;
      fifth = true;
    }
  

  
  }
  
  if (keyCode == 'F') {
    
    tenor = "F4";
    sixth = "D5";
    octave = "F5";
    
      float d = random (0,1);
  if (d < 0.99) {
    cantusinterval = sixth;
  } else {
    cantusinterval = octave;
  }
    
    if (fifth) {
      bass = "D4";
      contra = "A4";
      cantus = cantusinterval;
      fifth = false;
    } else {
      bass = "Bb3";
      contra = "Bb4";
      cantus = cantusinterval;
      fifth = true;
    }

  
  }
  
  if (keyCode == 'G') {
    
    tenor = "G4";
    sixth = "Eb5";
    octave = "G5";
    
      float d = random (0,1);
  if (d < 0.99) {
    cantusinterval = sixth;
  } else {
    cantusinterval = octave;
  }
    
    if (fifth) {
      bass = "Eb4";
      contra = "Bb4";
      cantus = cantusinterval;
      fifth = false;
    } else {
      bass = "C4";
      contra = "C5";
      cantus = cantusinterval;
      fifth = true;
    }
  

  }
  
   if (keyCode == 'H') {
    
     tenor = "A4";
     sixth = "F5";
    octave = "A5";
    
      float d = random (0,1);
  if (d < 0.99) {
    cantusinterval = sixth;
  } else {
    cantusinterval = octave;
  }
  
    if (fifth) {
      bass = "F4";
      contra = "C5";
      cantus = cantusinterval;
      fifth = false;
    } else {
      bass = "D4";
      contra = "D5";
      cantus = cantusinterval;
      fifth = true;
    }
  
  }
}