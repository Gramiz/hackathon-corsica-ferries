Pod::Spec.new do |s|
  s.name           = 'WalletButton'
  s.version        = '1.0.0'
  s.summary        = 'Bouton officiel « Ajouter à Cartes Apple » (PKAddPassButton).'
  s.license        = 'UNLICENSED'
  s.author         = 'Corsica Cabines'
  s.homepage       = 'https://github.com/Gramiz/hackathon-corsica-ferries'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'PassKit'
  s.source_files   = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
