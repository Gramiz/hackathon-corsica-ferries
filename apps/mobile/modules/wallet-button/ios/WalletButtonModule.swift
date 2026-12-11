import ExpoModulesCore
import PassKit

public class WalletButtonModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WalletButton")
    View(WalletButtonView.self) {
      Events("onAdd")
    }
  }
}

/// Le bouton d'Apple : logo, texte et langue sont fournis par le système.
final class WalletButtonView: ExpoView {
  let onAdd = EventDispatcher()
  private let button = PKAddPassButton(addPassButtonStyle: .blackOutline)

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    button.addTarget(self, action: #selector(pressed), for: .touchUpInside)
    addSubview(button)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    button.frame = bounds
  }

  @objc private func pressed() {
    onAdd([:])
  }
}
