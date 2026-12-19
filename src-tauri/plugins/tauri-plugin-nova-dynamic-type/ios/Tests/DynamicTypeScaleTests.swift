import XCTest
import UIKit
@testable import tauri_plugin_nova_dynamic_type

final class DynamicTypeScaleTests: XCTestCase {
  func testLargeCategoryIsTheOneHundredPercentBaseline() {
    XCTAssertEqual(NovaDynamicTypeScale.factor(for: .large), 1, accuracy: 0.001)
  }

  func testSmallerSystemCategoryProducesAScaleBelowOne() {
    XCTAssertLessThan(NovaDynamicTypeScale.factor(for: .extraSmall), 1)
  }

  func testStandardAndAccessibilityCategoriesIncreaseMonotonically() {
    let extraLarge = NovaDynamicTypeScale.factor(for: .extraLarge)
    let extraExtraLarge = NovaDynamicTypeScale.factor(for: .extraExtraLarge)
    let accessibility = NovaDynamicTypeScale.factor(
      for: .accessibilityExtraExtraExtraLarge
    )

    XCTAssertGreaterThan(extraLarge, 1)
    XCTAssertGreaterThan(extraExtraLarge, extraLarge)
    XCTAssertGreaterThan(accessibility, extraExtraLarge)
    XCTAssertLessThanOrEqual(accessibility, 4)
  }

  func testAllPublicCategoriesProduceFinitePositiveFactors() {
    let categories: [UIContentSizeCategory] = [
      .extraSmall,
      .small,
      .medium,
      .large,
      .extraLarge,
      .extraExtraLarge,
      .extraExtraExtraLarge,
      .accessibilityMedium,
      .accessibilityLarge,
      .accessibilityExtraLarge,
      .accessibilityExtraExtraLarge,
      .accessibilityExtraExtraExtraLarge,
    ]

    for category in categories {
      let factor = NovaDynamicTypeScale.factor(for: category)
      XCTAssertTrue(factor.isFinite, "Non-finite factor for \(category)")
      XCTAssertGreaterThan(factor, 0, "Non-positive factor for \(category)")
    }
  }
}
