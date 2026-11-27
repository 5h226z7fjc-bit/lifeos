const Wellness = (() => {
  const habits = [
    ['creatine','Take creatine'], ['water','Drink enough water'],
    ['stretch','Stretch'], ['read','Read for 20 minutes',20,'minutes'],
    ['journal','Journal before bed'], ['sleep','Get 8 hours of sleep',8,'hours'],
    ['recovery','Complete a recovery routine'], ['bed','Make my bed'],
    ['prayer','Pray or spend time with God'], ['priorities','Complete my daily priorities'],
    ['tomorrow','Prepare for tomorrow']
  ].map(([id,title,target='',units=''])=>({id:'suggested-habit-'+id,title,target,units}));

  const routines = [
    ['Stretching & mobility', [
      'Easy walk — 2 min — Walk at a relaxed pace and let your breathing settle.',
      'Ankle circles — 30 sec per side — Seated, make small, slow circles in both directions.',
      'Calf stretch — 20 sec per side — Face a wall and keep the back heel down. Use a gentle stretch.',
      'Seated trunk turns — 30 sec per side — Turn gently from the upper back with both feet down.'
    ]],
    ['Foam rolling', [
      'Calves — 30 sec per side — Use light pressure on the muscle. Avoid the Achilles and back of the knee.',
      'Quads — 30 sec per side — Roll slowly on the front of the thigh, stopping well above the kneecap.',
      'Glutes — 30 sec per side — Support your weight with both hands and use gentle pressure.'
    ]],
    ['Knee & lower body', [
      'Easy walk — 2 min — Use a level surface and a comfortable pace.',
      'Seated heel slides — 30 sec per side — Slide your heel forward and back through a comfortable range.',
      'Ankle pumps — 30 sec per side — Seated, slowly point and flex your foot without forcing it.',
      'Supported calf stretch — 20 sec per side — Use a wall for balance and keep the stretch mild.'
    ]],
    ['Upper body', [
      'Shoulder rolls — 45 sec — Sit or stand tall and make slow circles in both directions.',
      'Across-body shoulder stretch — 20 sec per side — Support the upper arm and pull gently, below shoulder height.',
      'Forearm rotations — 30 sec per side — With elbows at your sides, slowly turn palms up and down.'
    ]],
    ['Post-practice', [
      'Cool-down walk — 3 min — Start at an easy pace and slow as your breathing settles.',
      'Gentle calf stretch — 20 sec per side — Keep the heel down and stop at mild tension.',
      'Practice check-in — 1 min — Note any unusual discomfort or fatigue to share with your athletic trainer.'
    ]],
    ['Rest day', [
      'Optional easy walk — 5 min — Skip it if movement increases discomfort or your trainer has advised rest.',
      'Relaxed breathing — 2 min — Sit comfortably and breathe at an easy pace.',
      'Check-in and plan — 1 min — Note sleep, energy and anything to bring up with your athletic trainer.'
    ]]
  ];
  const regions = [
    ['Neck',50,14], ['Left shoulder',29,23], ['Right shoulder',71,23], ['Chest',50,30],
    ['Left arm',20,40], ['Right arm',80,40], ['Upper back',37,45], ['Lower back',63,45],
    ['Left hip',34,58], ['Right hip',66,58], ['Left thigh',31,70], ['Right thigh',69,70],
    ['Left knee',31,82], ['Right knee',69,82], ['Left calf / ankle',31,94], ['Right calf / ankle',69,94]
  ];
  return {habits,routines,regions};
})();
